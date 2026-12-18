const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');

const DB_DIR = path.join(__dirname, '../../data');
const DB_FILE = path.join(DB_DIR, 'smartcare-db.json');

const modelRegistry = new Map();
let memoryStore = null;

/**
 * Returns true when the server should use local JSON file storage instead of MongoDB.
 */
const isLocalDbEnabled = () => {
  return !process.env.MONGODB_URI || process.env.USE_LOCAL_DB === 'true';
};

/**
 * Loads the persisted JSON store into memory, initializing the file if absent.
 */
const loadStore = () => {
  if (memoryStore) return memoryStore;
  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }
  if (fs.existsSync(DB_FILE)) {
    try {
      const raw = fs.readFileSync(DB_FILE, 'utf8');
      memoryStore = raw ? JSON.parse(raw) : {};
    } catch (error) {
      console.error('[LocalDB] Failed reading store, initializing empty store:', error.message);
      memoryStore = {};
    }
  } else {
    memoryStore = {};
  }
  return memoryStore;
};

/**
 * Flushes the in-memory store to disk.
 */
const saveStore = () => {
  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }
  fs.writeFileSync(DB_FILE, JSON.stringify(memoryStore, null, 2), 'utf8');
};

/**
 * Returns the array for a named collection inside the store.
 */
const getCollection = (name) => {
  const store = loadStore();
  if (!Array.isArray(store[name])) {
    store[name] = [];
  }
  return store[name];
};

const generateId = () => crypto.randomBytes(12).toString('hex');

const cloneValue = (val) => {
  if (val instanceof Date) return val.toISOString();
  if (Array.isArray(val)) return val.map(cloneValue);
  if (val && typeof val === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(val)) {
      out[k] = cloneValue(v);
    }
    return out;
  }
  return val;
};

const getByPath = (obj, dotPath) => {
  if (!obj || !dotPath) return undefined;
  return dotPath.split('.').reduce((acc, part) => (acc == null ? undefined : acc[part]), obj);
};

const setByPath = (obj, dotPath, value) => {
  const parts = dotPath.split('.');
  let curr = obj;
  for (let i = 0; i < parts.length - 1; i += 1) {
    const key = parts[i];
    if (!curr[key] || typeof curr[key] !== 'object') {
      curr[key] = {};
    }
    curr = curr[key];
  }
  curr[parts[parts.length - 1]] = value;
};

const toComparable = (val) => {
  if (val instanceof Date) return val.getTime();
  if (typeof val === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(val)) {
    const ts = Date.parse(val);
    if (!Number.isNaN(ts)) return ts;
  }
  return val;
};

const valuesEqual = (a, b) => {
  if (a === b) return true;
  if (a == null || b == null) return false;
  if (a instanceof Date || b instanceof Date) {
    return toComparable(a) === toComparable(b);
  }
  if (typeof a === 'object' && a._id) return String(a._id) === String(b);
  if (typeof b === 'object' && b._id) return String(a) === String(b._id);
  return String(a) === String(b) && typeof a !== 'boolean' && typeof b !== 'boolean'
    ? true
    : a === b;
};

const matchesCondition = (fieldVal, cond) => {
  if (cond && typeof cond === 'object' && !Array.isArray(cond) && !(cond instanceof Date) && !(cond instanceof RegExp)) {
    const ops = Object.keys(cond);
    const hasMongoOp = ops.some((k) => k.startsWith('$'));
    if (hasMongoOp) {
      if ('$ne' in cond && valuesEqual(fieldVal, cond.$ne)) return false;
      if ('$in' in cond) {
        const list = cond.$in || [];
        if (Array.isArray(fieldVal)) {
          if (!fieldVal.some((item) => list.some((t) => valuesEqual(item, t)))) return false;
        } else if (!list.some((t) => valuesEqual(fieldVal, t))) {
          return false;
        }
      }
      if ('$gt' in cond && !(toComparable(fieldVal) > toComparable(cond.$gt))) return false;
      if ('$gte' in cond && !(toComparable(fieldVal) >= toComparable(cond.$gte))) return false;
      if ('$lt' in cond && !(toComparable(fieldVal) < toComparable(cond.$lt))) return false;
      if ('$lte' in cond && !(toComparable(fieldVal) <= toComparable(cond.$lte))) return false;
      if ('$regex' in cond) {
        const regex = cond.$regex instanceof RegExp
          ? cond.$regex
          : new RegExp(cond.$regex, cond.$options || '');
        if (!regex.test(String(fieldVal || ''))) return false;
      }
      return true;
    }
  }

  if (cond instanceof RegExp) {
    return cond.test(String(fieldVal || ''));
  }

  if (Array.isArray(fieldVal) && !Array.isArray(cond)) {
    return fieldVal.some((item) => valuesEqual(item, cond));
  }

  return valuesEqual(fieldVal, cond);
};

const matchesFilter = (doc, filter = {}, schema) => {
  if (!filter || Object.keys(filter).length === 0) return true;

  for (const [key, expected] of Object.entries(filter)) {
    if (key === '$or' && Array.isArray(expected)) {
      if (!expected.some((subFilter) => matchesFilter(doc, subFilter, schema))) {
        return false;
      }
      continue;
    }

    const schemaPath = schema?.paths?.[key];
    let normalizedExpected = expected;
    if (typeof expected === 'string' && schemaPath?.options?.lowercase) {
      normalizedExpected = expected.toLowerCase().trim();
    }

    const actual = getByPath(doc, key);
    if (!matchesCondition(actual, normalizedExpected)) {
      return false;
    }
  }
  return true;
};

const extractSchemaDefaults = (schema) => {
  const defaults = {};
  const refs = {};
  const uniqueFields = [];

  for (const [pathName, schemaType] of Object.entries(schema.paths)) {
    if (pathName === '_id' || pathName === '__v') continue;
    const opts = schemaType.options || {};

    if (opts.ref) {
      refs[pathName] = opts.ref;
    }
    if (opts.unique) {
      uniqueFields.push(pathName);
    }
    if (opts.default !== undefined) {
      defaults[pathName] = opts.default;
    }
  }

  return { defaults, refs, uniqueFields };
};

const applyDefaultsAndFormat = (rawDoc, schema, defaults) => {
  const doc = cloneValue(rawDoc);

  for (const [pathName, defaultVal] of Object.entries(defaults)) {
    if (getByPath(doc, pathName) === undefined) {
      const val = typeof defaultVal === 'function' ? defaultVal() : cloneValue(defaultVal);
      setByPath(doc, pathName, val);
    }
  }

  for (const [pathName, schemaType] of Object.entries(schema.paths)) {
    const opts = schemaType.options || {};
    const current = getByPath(doc, pathName);
    if (typeof current === 'string') {
      let next = opts.trim ? current.trim() : current;
      if (opts.lowercase) next = next.toLowerCase();
      setByPath(doc, pathName, next);
    }
  }

  return doc;
};

const collapseRefs = (doc, refs) => {
  const collapsed = cloneValue(doc);
  for (const refPath of Object.keys(refs)) {
    const val = getByPath(collapsed, refPath);
    if (val && typeof val === 'object' && val._id) {
      setByPath(collapsed, refPath, String(val._id));
    }
  }
  return collapsed;
};

const applySelect = (doc, selectSpec) => {
  if (!selectSpec) return doc;
  const tokens = typeof selectSpec === 'string'
    ? selectSpec.trim().split(/\s+/).filter(Boolean)
    : Object.entries(selectSpec).map(([k, v]) => (v ? k : `-${k}`));

  if (tokens.length === 0) return doc;

  const isExclusion = tokens.every((t) => t.startsWith('-'));
  if (isExclusion) {
    const excluded = new Set(tokens.map((t) => t.slice(1)));
    for (const key of excluded) {
      delete doc[key];
    }
    return doc;
  }

  const out = { _id: doc._id };
  for (const token of tokens) {
    if (!token.startsWith('-')) {
      out[token] = doc[token];
    }
  }
  return out;
};

const populateDocument = (doc, populateSpecs, schema) => {
  if (!doc || populateSpecs.length === 0) return doc;

  for (const spec of populateSpecs) {
    const norm = typeof spec === 'string'
      ? { path: spec, select: null, populate: null }
      : { path: spec.path, select: spec.select || null, populate: spec.populate || null };

    const refModelName = schema?.paths?.[norm.path]?.options?.ref;
    const targetEntry = refModelName ? modelRegistry.get(refModelName) : null;
    if (!targetEntry) continue;

    const refId = getByPath(doc, norm.path);
    if (!refId || typeof refId === 'object') continue;

    const targetCol = getCollection(targetEntry.name);
    const found = targetCol.find((item) => String(item._id) === String(refId));
    if (!found) {
      setByPath(doc, norm.path, null);
      continue;
    }

    let populatedChild = cloneValue(found);
    if (norm.populate) {
      const childPopulates = Array.isArray(norm.populate) ? norm.populate : [norm.populate];
      populatedChild = populateDocument(populatedChild, childPopulates, targetEntry.schema);
    }
    if (norm.select) {
      populatedChild = applySelect(populatedChild, norm.select);
    }
    setByPath(doc, norm.path, populatedChild);
  }

  return doc;
};

const sortDocuments = (docs, sortSpec) => {
  if (!sortSpec || Object.keys(sortSpec).length === 0) return docs;
  const entries = Object.entries(sortSpec);
  return [...docs].sort((a, b) => {
    for (const [field, dir] of entries) {
      const va = toComparable(getByPath(a, field));
      const vb = toComparable(getByPath(b, field));
      if (va === vb) continue;
      if (va == null) return 1;
      if (vb == null) return -1;
      return (va < vb ? -1 : 1) * (dir >= 0 ? 1 : -1);
    }
    return 0;
  });
};

/**
 * Chainable Mongoose-compatible Query builder for local JSON collections.
 */
class LocalQuery {
  constructor({ model, filter = {}, isSingle = false }) {
    this._model = model;
    this._filter = filter;
    this._isSingle = isSingle;
    this._sortSpec = null;
    this._limitVal = null;
    this._selectSpec = null;
    this._populates = [];
    this._distinctField = null;
  }

  sort(spec) {
    this._sortSpec = spec;
    return this;
  }

  limit(n) {
    this._limitVal = n;
    return this;
  }

  select(spec) {
    this._selectSpec = spec;
    return this;
  }

  populate(pathOrObj, selectFields) {
    if (typeof pathOrObj === 'string') {
      this._populates.push({ path: pathOrObj, select: selectFields || null });
    } else if (Array.isArray(pathOrObj)) {
      this._populates.push(...pathOrObj);
    } else if (pathOrObj && typeof pathOrObj === 'object') {
      this._populates.push(pathOrObj);
    }
    return this;
  }

  distinct(field) {
    this._distinctField = field;
    return this;
  }

  async exec() {
    const col = getCollection(this._model._modelName);
    let matches = col.filter((item) => matchesFilter(item, this._filter, this._model._schema));

    if (this._distinctField) {
      const seen = new Set();
      const uniqueVals = [];
      for (const item of matches) {
        const val = getByPath(item, this._distinctField);
        if (val !== undefined && !seen.has(String(val))) {
          seen.add(String(val));
          uniqueVals.push(val);
        }
      }
      return uniqueVals;
    }

    if (this._sortSpec) {
      matches = sortDocuments(matches, this._sortSpec);
    }

    if (this._isSingle) {
      if (matches.length === 0) return null;
      let doc = this._model._hydrate(matches[0]);
      doc = populateDocument(doc, this._populates, this._model._schema);
      if (this._selectSpec) applySelect(doc, this._selectSpec);
      return doc;
    }

    if (typeof this._limitVal === 'number') {
      matches = matches.slice(0, this._limitVal);
    }

    return matches.map((raw) => {
      const doc = this._model._hydrate(raw);
      populateDocument(doc, this._populates, this._model._schema);
      if (this._selectSpec) applySelect(doc, this._selectSpec);
      return doc;
    });
  }

  then(resolve, reject) {
    return this.exec().then(resolve, reject);
  }

  catch(reject) {
    return this.exec().catch(reject);
  }
}

/**
 * Creates a Mongoose-compatible Model backed by backend/data/smartcare-db.json.
 */
const createLocalModel = (name, schema) => {
  const { defaults, refs, uniqueFields } = extractSchemaDefaults(schema);
  const hasTimestamps = Boolean(schema.options?.timestamps);

  const checkUniqueConstraints = (doc, excludeId = null) => {
    const col = getCollection(name);

    for (const field of uniqueFields) {
      const val = getByPath(doc, field);
      if (val === undefined || val === null) continue;
      const conflict = col.find(
        (existing) => String(existing._id) !== String(excludeId) && valuesEqual(getByPath(existing, field), val)
      );
      if (conflict) {
        const err = new Error(`Duplicate key error on ${name}.${field}`);
        err.code = 11000;
        throw err;
      }
    }

    if (name === 'Appointment' && doc.status !== 'cancelled') {
      const conflict = col.find(
        (existing) =>
          String(existing._id) !== String(excludeId) &&
          existing.status !== 'cancelled' &&
          String(existing.doctorId) === String(doc.doctorId) &&
          existing.date === doc.date &&
          existing.time === doc.time
      );
      if (conflict) {
        const err = new Error('Duplicate appointment slot');
        err.code = 11000;
        throw err;
      }
    }
  };

  const hashPasswordIfNeeded = async (doc, previousPassword = null) => {
    if (name !== 'User' || !doc.password) return;
    const isAlreadyHashed = typeof doc.password === 'string' && doc.password.startsWith('$2');
    if (!isAlreadyHashed || (previousPassword && doc.password !== previousPassword && !isAlreadyHashed)) {
      const salt = await bcrypt.genSalt(10);
      doc.password = await bcrypt.hash(doc.password, salt);
    }
  };

  class LocalModel {
    constructor(data = {}) {
      const prepared = applyDefaultsAndFormat(data, schema, defaults);
      Object.assign(this, prepared);
      if (!this._id) this._id = generateId();
    }

    async save() {
      const col = getCollection(name);
      const existingIdx = col.findIndex((item) => String(item._id) === String(this._id));
      const existingDoc = existingIdx >= 0 ? col[existingIdx] : null;

      let toPersist = collapseRefs(this, refs);
      // Strip attached instance methods from persisted JSON
      for (const methodName of Object.keys(schema.methods || {})) {
        delete toPersist[methodName];
      }

      toPersist = applyDefaultsAndFormat(toPersist, schema, defaults);
      await hashPasswordIfNeeded(toPersist, existingDoc?.password);

      const nowIso = new Date().toISOString();
      if (hasTimestamps) {
        if (!toPersist.createdAt) toPersist.createdAt = existingDoc?.createdAt || nowIso;
        toPersist.updatedAt = nowIso;
      }

      checkUniqueConstraints(toPersist, existingDoc ? existingDoc._id : null);

      if (existingIdx >= 0) {
        col[existingIdx] = toPersist;
      } else {
        col.push(toPersist);
      }
      saveStore();

      this.password = toPersist.password;
      if (hasTimestamps) {
        this.createdAt = toPersist.createdAt;
        this.updatedAt = toPersist.updatedAt;
      }
      return this;
    }
  }

  for (const [methodName, fn] of Object.entries(schema.methods || {})) {
    LocalModel.prototype[methodName] = fn;
  }

  LocalModel._modelName = name;
  LocalModel._schema = schema;
  LocalModel._hydrate = (raw) => {
    const instance = new LocalModel(cloneValue(raw));
    return instance;
  };

  LocalModel.create = async (data) => {
    const doc = new LocalModel(data);
    await doc.save();
    return doc;
  };

  LocalModel.find = (filter = {}) => new LocalQuery({ model: LocalModel, filter, isSingle: false });

  LocalModel.findOne = (filter = {}) => new LocalQuery({ model: LocalModel, filter, isSingle: true });

  LocalModel.findById = (id) => {
    if (!id) return new LocalQuery({ model: LocalModel, filter: { _id: '__none__' }, isSingle: true });
    return new LocalQuery({ model: LocalModel, filter: { _id: String(id) }, isSingle: true });
  };

  LocalModel.countDocuments = async (filter = {}) => {
    const col = getCollection(name);
    return col.filter((item) => matchesFilter(item, filter, schema)).length;
  };

  LocalModel.findOneAndUpdate = async (filter = {}, update = {}, options = {}) => {
    const col = getCollection(name);
    const idx = col.findIndex((item) => matchesFilter(item, filter, schema));
    const patch = update.$set ? { ...update.$set } : { ...update };

    if (idx >= 0) {
      const merged = { ...col[idx], ...patch };
      const instance = LocalModel._hydrate(merged);
      await instance.save();
      return instance;
    }

    if (options.upsert) {
      const base = {};
      for (const [k, v] of Object.entries(filter)) {
        if (!k.startsWith('$') && (typeof v !== 'object' || v === null)) {
          base[k] = v;
        }
      }
      const instance = new LocalModel({ ...base, ...patch });
      await instance.save();
      return instance;
    }

    return null;
  };

  LocalModel.updateOne = async (filter = {}, update = {}) => {
    const updated = await LocalModel.findOneAndUpdate(filter, update, {});
    return { modifiedCount: updated ? 1 : 0 };
  };

  LocalModel.updateMany = async (filter = {}, update = {}) => {
    const col = getCollection(name);
    const patch = update.$set ? { ...update.$set } : { ...update };
    let count = 0;

    for (let i = 0; i < col.length; i += 1) {
      if (matchesFilter(col[i], filter, schema)) {
        const merged = { ...col[i], ...cloneValue(patch) };
        if (hasTimestamps) merged.updatedAt = new Date().toISOString();
        col[i] = merged;
        count += 1;
      }
    }

    if (count > 0) saveStore();
    return { modifiedCount: count };
  };

  LocalModel.findByIdAndDelete = async (id) => {
    const col = getCollection(name);
    const idx = col.findIndex((item) => String(item._id) === String(id));
    if (idx < 0) return null;
    const [removed] = col.splice(idx, 1);
    saveStore();
    return LocalModel._hydrate(removed);
  };

  LocalModel.aggregate = async (pipeline = []) => {
    let rows = cloneValue(getCollection(name));

    for (const stage of pipeline) {
      if (stage.$match) {
        rows = rows.filter((r) => matchesFilter(r, stage.$match, schema));
      } else if (stage.$group) {
        const { _id: groupExpr, ...accumulators } = stage.$group;
        const groupField = typeof groupExpr === 'string' && groupExpr.startsWith('$')
          ? groupExpr.slice(1)
          : null;
        const groups = new Map();

        for (const row of rows) {
          const key = groupField ? getByPath(row, groupField) : groupExpr;
          const mapKey = String(key);
          if (!groups.has(mapKey)) {
            const initial = { _id: key };
            for (const accKey of Object.keys(accumulators)) {
              initial[accKey] = 0;
            }
            groups.set(mapKey, initial);
          }
          const bucket = groups.get(mapKey);
          for (const [accKey, accSpec] of Object.entries(accumulators)) {
            if (accSpec && '$sum' in accSpec) {
              bucket[accKey] += typeof accSpec.$sum === 'number' ? accSpec.$sum : 1;
            }
          }
        }
        rows = Array.from(groups.values());
      }
    }

    return rows;
  };

  modelRegistry.set(name, { name, schema, model: LocalModel });
  return LocalModel;
};

/**
 * Factory returning either the local JSON model or standard Mongoose model.
 */
const createModel = (name, schema) => {
  if (isLocalDbEnabled()) {
    return createLocalModel(name, schema);
  }
  return mongoose.model(name, schema);
};

module.exports = {
  createModel,
  isLocalDbEnabled,
  DB_FILE,
};
