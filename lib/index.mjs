import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
// node_modules/.pnpm/zod@4.4.3/node_modules/zod/v4/core/core.js
var _a$1;
/* @__NO_SIDE_EFFECTS__ */
function $constructor(name, initializer, params) {
	function init(inst, def) {
		if (!inst._zod) Object.defineProperty(inst, "_zod", {
			value: {
				def,
				constr: _,
				traits: /* @__PURE__ */ new Set()
			},
			enumerable: false
		});
		if (inst._zod.traits.has(name)) return;
		inst._zod.traits.add(name);
		initializer(inst, def);
		const proto = _.prototype;
		const keys = Object.keys(proto);
		for (let i = 0; i < keys.length; i++) {
			const k = keys[i];
			if (!(k in inst)) inst[k] = proto[k].bind(inst);
		}
	}
	const Parent = params?.Parent ?? Object;
	class Definition extends Parent {}
	Object.defineProperty(Definition, "name", { value: name });
	function _(def) {
		var _a;
		const inst = params?.Parent ? new Definition() : this;
		init(inst, def);
		(_a = inst._zod).deferred ?? (_a.deferred = []);
		for (const fn of inst._zod.deferred) fn();
		return inst;
	}
	Object.defineProperty(_, "init", { value: init });
	Object.defineProperty(_, Symbol.hasInstance, { value: (inst) => {
		if (params?.Parent && inst instanceof params.Parent) return true;
		return inst?._zod?.traits?.has(name);
	} });
	Object.defineProperty(_, "name", { value: name });
	return _;
}
var $ZodAsyncError = class extends Error {
	constructor() {
		super(`Encountered Promise during synchronous parse. Use .parseAsync() instead.`);
	}
};
var $ZodEncodeError = class extends Error {
	constructor(name) {
		super(`Encountered unidirectional transform during encode: ${name}`);
		this.name = "ZodEncodeError";
	}
};
(_a$1 = globalThis).__zod_globalConfig ?? (_a$1.__zod_globalConfig = {});
const globalConfig = globalThis.__zod_globalConfig;
function config(newConfig) {
	if (newConfig) Object.assign(globalConfig, newConfig);
	return globalConfig;
}
// node_modules/.pnpm/zod@4.4.3/node_modules/zod/v4/core/util.js
function getEnumValues(entries) {
	const numericValues = Object.values(entries).filter((v) => typeof v === "number");
	return Object.entries(entries).filter(([k, _]) => numericValues.indexOf(+k) === -1).map(([_, v]) => v);
}
function jsonStringifyReplacer(_, value) {
	if (typeof value === "bigint") return value.toString();
	return value;
}
function cached(getter) {
	return { get value() {
		{
			const value = getter();
			Object.defineProperty(this, "value", { value });
			return value;
		}
	} };
}
function nullish(input) {
	return input === null || input === void 0;
}
function cleanRegex(source) {
	const start = source.startsWith("^") ? 1 : 0;
	const end = source.endsWith("$") ? source.length - 1 : source.length;
	return source.slice(start, end);
}
function floatSafeRemainder(val, step) {
	const ratio = val / step;
	const roundedRatio = Math.round(ratio);
	const tolerance = Number.EPSILON * Math.max(Math.abs(ratio), 1);
	if (Math.abs(ratio - roundedRatio) < tolerance) return 0;
	return ratio - roundedRatio;
}
const EVALUATING = /* @__PURE__*/ Symbol("evaluating");
function defineLazy(object, key, getter) {
	let value = void 0;
	Object.defineProperty(object, key, {
		get() {
			if (value === EVALUATING) return;
			if (value === void 0) {
				value = EVALUATING;
				value = getter();
			}
			return value;
		},
		set(v) {
			Object.defineProperty(object, key, { value: v });
		},
		configurable: true
	});
}
function assignProp(target, prop, value) {
	Object.defineProperty(target, prop, {
		value,
		writable: true,
		enumerable: true,
		configurable: true
	});
}
function mergeDefs(...defs) {
	const mergedDescriptors = {};
	for (const def of defs) {
		const descriptors = Object.getOwnPropertyDescriptors(def);
		Object.assign(mergedDescriptors, descriptors);
	}
	return Object.defineProperties({}, mergedDescriptors);
}
function esc(str) {
	return JSON.stringify(str);
}
function slugify(input) {
	return input.toLowerCase().trim().replace(/[^\w\s-]/g, "").replace(/[\s_-]+/g, "-").replace(/^-+|-+$/g, "");
}
const captureStackTrace = "captureStackTrace" in Error ? Error.captureStackTrace : (..._args) => {};
function isObject(data) {
	return typeof data === "object" && data !== null && !Array.isArray(data);
}
const allowsEval = /* @__PURE__*/ cached(() => {
	if (globalConfig.jitless) return false;
	if (typeof navigator !== "undefined" && navigator?.userAgent?.includes("Cloudflare")) return false;
	try {
		new Function("");
		return true;
	} catch (_) {
		return false;
	}
});
function isPlainObject(o) {
	if (isObject(o) === false) return false;
	const ctor = o.constructor;
	if (ctor === void 0) return true;
	if (typeof ctor !== "function") return true;
	const prot = ctor.prototype;
	if (isObject(prot) === false) return false;
	if (Object.prototype.hasOwnProperty.call(prot, "isPrototypeOf") === false) return false;
	return true;
}
function shallowClone(o) {
	if (isPlainObject(o)) return { ...o };
	if (Array.isArray(o)) return [...o];
	if (o instanceof Map) return new Map(o);
	if (o instanceof Set) return new Set(o);
	return o;
}
const propertyKeyTypes = /* @__PURE__*/ new Set([
	"string",
	"number",
	"symbol"
]);
function escapeRegex(str) {
	return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function clone(inst, def, params) {
	const cl = new inst._zod.constr(def ?? inst._zod.def);
	if (!def || params?.parent) cl._zod.parent = inst;
	return cl;
}
function normalizeParams(_params) {
	const params = _params;
	if (!params) return {};
	if (typeof params === "string") return { error: () => params };
	if (params?.message !== void 0) {
		if (params?.error !== void 0) throw new Error("Cannot specify both `message` and `error` params");
		params.error = params.message;
	}
	delete params.message;
	if (typeof params.error === "string") return {
		...params,
		error: () => params.error
	};
	return params;
}
function optionalKeys(shape) {
	return Object.keys(shape).filter((k) => {
		return shape[k]._zod.optin === "optional" && shape[k]._zod.optout === "optional";
	});
}
const NUMBER_FORMAT_RANGES = {
	safeint: [Number.MIN_SAFE_INTEGER, Number.MAX_SAFE_INTEGER],
	int32: [-2147483648, 2147483647],
	uint32: [0, 4294967295],
	float32: [-34028234663852886e22, 34028234663852886e22],
	float64: [-Number.MAX_VALUE, Number.MAX_VALUE]
};
function pick(schema, mask) {
	const currDef = schema._zod.def;
	const checks = currDef.checks;
	if (checks && checks.length > 0) throw new Error(".pick() cannot be used on object schemas containing refinements");
	return clone(schema, mergeDefs(schema._zod.def, {
		get shape() {
			const newShape = {};
			for (const key in mask) {
				if (!(key in currDef.shape)) throw new Error(`Unrecognized key: "${key}"`);
				if (!mask[key]) continue;
				newShape[key] = currDef.shape[key];
			}
			assignProp(this, "shape", newShape);
			return newShape;
		},
		checks: []
	}));
}
function omit(schema, mask) {
	const currDef = schema._zod.def;
	const checks = currDef.checks;
	if (checks && checks.length > 0) throw new Error(".omit() cannot be used on object schemas containing refinements");
	return clone(schema, mergeDefs(schema._zod.def, {
		get shape() {
			const newShape = { ...schema._zod.def.shape };
			for (const key in mask) {
				if (!(key in currDef.shape)) throw new Error(`Unrecognized key: "${key}"`);
				if (!mask[key]) continue;
				delete newShape[key];
			}
			assignProp(this, "shape", newShape);
			return newShape;
		},
		checks: []
	}));
}
function extend(schema, shape) {
	if (!isPlainObject(shape)) throw new Error("Invalid input to extend: expected a plain object");
	const checks = schema._zod.def.checks;
	if (checks && checks.length > 0) {
		const existingShape = schema._zod.def.shape;
		for (const key in shape) if (Object.getOwnPropertyDescriptor(existingShape, key) !== void 0) throw new Error("Cannot overwrite keys on object schemas containing refinements. Use `.safeExtend()` instead.");
	}
	return clone(schema, mergeDefs(schema._zod.def, { get shape() {
		const _shape = {
			...schema._zod.def.shape,
			...shape
		};
		assignProp(this, "shape", _shape);
		return _shape;
	} }));
}
function safeExtend(schema, shape) {
	if (!isPlainObject(shape)) throw new Error("Invalid input to safeExtend: expected a plain object");
	return clone(schema, mergeDefs(schema._zod.def, { get shape() {
		const _shape = {
			...schema._zod.def.shape,
			...shape
		};
		assignProp(this, "shape", _shape);
		return _shape;
	} }));
}
function merge(a, b) {
	if (a._zod.def.checks?.length) throw new Error(".merge() cannot be used on object schemas containing refinements. Use .safeExtend() instead.");
	return clone(a, mergeDefs(a._zod.def, {
		get shape() {
			const _shape = {
				...a._zod.def.shape,
				...b._zod.def.shape
			};
			assignProp(this, "shape", _shape);
			return _shape;
		},
		get catchall() {
			return b._zod.def.catchall;
		},
		checks: b._zod.def.checks ?? []
	}));
}
function partial(Class, schema, mask) {
	const checks = schema._zod.def.checks;
	if (checks && checks.length > 0) throw new Error(".partial() cannot be used on object schemas containing refinements");
	return clone(schema, mergeDefs(schema._zod.def, {
		get shape() {
			const oldShape = schema._zod.def.shape;
			const shape = { ...oldShape };
			if (mask) for (const key in mask) {
				if (!(key in oldShape)) throw new Error(`Unrecognized key: "${key}"`);
				if (!mask[key]) continue;
				shape[key] = Class ? new Class({
					type: "optional",
					innerType: oldShape[key]
				}) : oldShape[key];
			}
			else for (const key in oldShape) shape[key] = Class ? new Class({
				type: "optional",
				innerType: oldShape[key]
			}) : oldShape[key];
			assignProp(this, "shape", shape);
			return shape;
		},
		checks: []
	}));
}
function required(Class, schema, mask) {
	return clone(schema, mergeDefs(schema._zod.def, { get shape() {
		const oldShape = schema._zod.def.shape;
		const shape = { ...oldShape };
		if (mask) for (const key in mask) {
			if (!(key in shape)) throw new Error(`Unrecognized key: "${key}"`);
			if (!mask[key]) continue;
			shape[key] = new Class({
				type: "nonoptional",
				innerType: oldShape[key]
			});
		}
		else for (const key in oldShape) shape[key] = new Class({
			type: "nonoptional",
			innerType: oldShape[key]
		});
		assignProp(this, "shape", shape);
		return shape;
	} }));
}
function aborted(x, startIndex = 0) {
	if (x.aborted === true) return true;
	for (let i = startIndex; i < x.issues.length; i++) if (x.issues[i]?.continue !== true) return true;
	return false;
}
function explicitlyAborted(x, startIndex = 0) {
	if (x.aborted === true) return true;
	for (let i = startIndex; i < x.issues.length; i++) if (x.issues[i]?.continue === false) return true;
	return false;
}
function prefixIssues(path, issues) {
	return issues.map((iss) => {
		var _a;
		(_a = iss).path ?? (_a.path = []);
		iss.path.unshift(path);
		return iss;
	});
}
function unwrapMessage(message) {
	return typeof message === "string" ? message : message?.message;
}
function finalizeIssue(iss, ctx, config) {
	const message = iss.message ? iss.message : unwrapMessage(iss.inst?._zod.def?.error?.(iss)) ?? unwrapMessage(ctx?.error?.(iss)) ?? unwrapMessage(config.customError?.(iss)) ?? unwrapMessage(config.localeError?.(iss)) ?? "Invalid input";
	const { inst: _inst, continue: _continue, input: _input, ...rest } = iss;
	rest.path ?? (rest.path = []);
	rest.message = message;
	if (ctx?.reportInput) rest.input = _input;
	return rest;
}
function getLengthableOrigin(input) {
	if (Array.isArray(input)) return "array";
	if (typeof input === "string") return "string";
	return "unknown";
}
function issue(...args) {
	const [iss, input, inst] = args;
	if (typeof iss === "string") return {
		message: iss,
		code: "custom",
		input,
		inst
	};
	return { ...iss };
}
// node_modules/.pnpm/zod@4.4.3/node_modules/zod/v4/core/errors.js
const initializer$1 = (inst, def) => {
	inst.name = "$ZodError";
	Object.defineProperty(inst, "_zod", {
		value: inst._zod,
		enumerable: false
	});
	Object.defineProperty(inst, "issues", {
		value: def,
		enumerable: false
	});
	inst.message = JSON.stringify(def, jsonStringifyReplacer, 2);
	Object.defineProperty(inst, "toString", {
		value: () => inst.message,
		enumerable: false
	});
};
const $ZodError = /* @__PURE__ */ $constructor("$ZodError", initializer$1);
const $ZodRealError = /* @__PURE__ */ $constructor("$ZodError", initializer$1, { Parent: Error });
function flattenError(error, mapper = (issue) => issue.message) {
	const fieldErrors = {};
	const formErrors = [];
	for (const sub of error.issues) if (sub.path.length > 0) {
		fieldErrors[sub.path[0]] = fieldErrors[sub.path[0]] || [];
		fieldErrors[sub.path[0]].push(mapper(sub));
	} else formErrors.push(mapper(sub));
	return {
		formErrors,
		fieldErrors
	};
}
function formatError(error, mapper = (issue) => issue.message) {
	const fieldErrors = { _errors: [] };
	const processError = (error, path = []) => {
		for (const issue of error.issues) if (issue.code === "invalid_union" && issue.errors.length) issue.errors.map((issues) => processError({ issues }, [...path, ...issue.path]));
		else if (issue.code === "invalid_key") processError({ issues: issue.issues }, [...path, ...issue.path]);
		else if (issue.code === "invalid_element") processError({ issues: issue.issues }, [...path, ...issue.path]);
		else {
			const fullpath = [...path, ...issue.path];
			if (fullpath.length === 0) fieldErrors._errors.push(mapper(issue));
			else {
				let curr = fieldErrors;
				let i = 0;
				while (i < fullpath.length) {
					const el = fullpath[i];
					if (!(i === fullpath.length - 1)) curr[el] = curr[el] || { _errors: [] };
					else {
						curr[el] = curr[el] || { _errors: [] };
						curr[el]._errors.push(mapper(issue));
					}
					curr = curr[el];
					i++;
				}
			}
		}
	};
	processError(error);
	return fieldErrors;
}
// node_modules/.pnpm/zod@4.4.3/node_modules/zod/v4/core/parse.js
const _parse = (_Err) => (schema, value, _ctx, _params) => {
	const ctx = _ctx ? {
		..._ctx,
		async: false
	} : { async: false };
	const result = schema._zod.run({
		value,
		issues: []
	}, ctx);
	if (result instanceof Promise) throw new $ZodAsyncError();
	if (result.issues.length) {
		const e = new ((_params?.Err) ?? _Err)(result.issues.map((iss) => finalizeIssue(iss, ctx, config())));
		captureStackTrace(e, _params?.callee);
		throw e;
	}
	return result.value;
};
const _parseAsync = (_Err) => async (schema, value, _ctx, params) => {
	const ctx = _ctx ? {
		..._ctx,
		async: true
	} : { async: true };
	let result = schema._zod.run({
		value,
		issues: []
	}, ctx);
	if (result instanceof Promise) result = await result;
	if (result.issues.length) {
		const e = new ((params?.Err) ?? _Err)(result.issues.map((iss) => finalizeIssue(iss, ctx, config())));
		captureStackTrace(e, params?.callee);
		throw e;
	}
	return result.value;
};
const _safeParse = (_Err) => (schema, value, _ctx) => {
	const ctx = _ctx ? {
		..._ctx,
		async: false
	} : { async: false };
	const result = schema._zod.run({
		value,
		issues: []
	}, ctx);
	if (result instanceof Promise) throw new $ZodAsyncError();
	return result.issues.length ? {
		success: false,
		error: new (_Err ?? $ZodError)(result.issues.map((iss) => finalizeIssue(iss, ctx, config())))
	} : {
		success: true,
		data: result.value
	};
};
const safeParse$1 = /* @__PURE__*/ _safeParse($ZodRealError);
const _safeParseAsync = (_Err) => async (schema, value, _ctx) => {
	const ctx = _ctx ? {
		..._ctx,
		async: true
	} : { async: true };
	let result = schema._zod.run({
		value,
		issues: []
	}, ctx);
	if (result instanceof Promise) result = await result;
	return result.issues.length ? {
		success: false,
		error: new _Err(result.issues.map((iss) => finalizeIssue(iss, ctx, config())))
	} : {
		success: true,
		data: result.value
	};
};
const safeParseAsync$1 = /* @__PURE__*/ _safeParseAsync($ZodRealError);
const _encode = (_Err) => (schema, value, _ctx) => {
	const ctx = _ctx ? {
		..._ctx,
		direction: "backward"
	} : { direction: "backward" };
	return _parse(_Err)(schema, value, ctx);
};
const _decode = (_Err) => (schema, value, _ctx) => {
	return _parse(_Err)(schema, value, _ctx);
};
const _encodeAsync = (_Err) => async (schema, value, _ctx) => {
	const ctx = _ctx ? {
		..._ctx,
		direction: "backward"
	} : { direction: "backward" };
	return _parseAsync(_Err)(schema, value, ctx);
};
const _decodeAsync = (_Err) => async (schema, value, _ctx) => {
	return _parseAsync(_Err)(schema, value, _ctx);
};
const _safeEncode = (_Err) => (schema, value, _ctx) => {
	const ctx = _ctx ? {
		..._ctx,
		direction: "backward"
	} : { direction: "backward" };
	return _safeParse(_Err)(schema, value, ctx);
};
const _safeDecode = (_Err) => (schema, value, _ctx) => {
	return _safeParse(_Err)(schema, value, _ctx);
};
const _safeEncodeAsync = (_Err) => async (schema, value, _ctx) => {
	const ctx = _ctx ? {
		..._ctx,
		direction: "backward"
	} : { direction: "backward" };
	return _safeParseAsync(_Err)(schema, value, ctx);
};
const _safeDecodeAsync = (_Err) => async (schema, value, _ctx) => {
	return _safeParseAsync(_Err)(schema, value, _ctx);
};
// node_modules/.pnpm/zod@4.4.3/node_modules/zod/v4/core/regexes.js
/**
* @deprecated CUID v1 is deprecated by its authors due to information leakage
* (timestamps embedded in the id). Use {@link cuid2} instead.
* See https://github.com/paralleldrive/cuid.
*/
const cuid = /^[cC][0-9a-z]{6,}$/;
const cuid2 = /^[0-9a-z]+$/;
const ulid = /^[0-9A-HJKMNP-TV-Za-hjkmnp-tv-z]{26}$/;
const xid = /^[0-9a-vA-V]{20}$/;
const ksuid = /^[A-Za-z0-9]{27}$/;
const nanoid = /^[a-zA-Z0-9_-]{21}$/;
/** ISO 8601-1 duration regex. Does not support the 8601-2 extensions like negative durations or fractional/negative components. */
const duration$1 = /^P(?:(\d+W)|(?!.*W)(?=\d|T\d)(\d+Y)?(\d+M)?(\d+D)?(T(?=\d)(\d+H)?(\d+M)?(\d+([.,]\d+)?S)?)?)$/;
/** A regex for any UUID-like identifier: 8-4-4-4-12 hex pattern */
const guid = /^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})$/;
/** Returns a regex for validating an RFC 9562/4122 UUID.
*
* @param version Optionally specify a version 1-8. If no version is specified, all versions are supported. */
const uuid = (version) => {
	if (!version) return /^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$/;
	return new RegExp(`^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-${version}[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12})$`);
};
/** Practical email validation */
const email = /^(?!\.)(?!.*\.\.)([A-Za-z0-9_'+\-\.]*)[A-Za-z0-9_+-]@([A-Za-z0-9][A-Za-z0-9\-]*\.)+[A-Za-z]{2,}$/;
const _emoji$1 = `^(\\p{Extended_Pictographic}|\\p{Emoji_Component})+$`;
function emoji() {
	return new RegExp(_emoji$1, "u");
}
const ipv4 = /^(?:(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])$/;
const ipv6 = /^(([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:))$/;
const cidrv4 = /^((25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\/([0-9]|[1-2][0-9]|3[0-2])$/;
const cidrv6 = /^(([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}|::|([0-9a-fA-F]{1,4})?::([0-9a-fA-F]{1,4}:?){0,6})\/(12[0-8]|1[01][0-9]|[1-9]?[0-9])$/;
const base64 = /^$|^(?:[0-9a-zA-Z+/]{4})*(?:(?:[0-9a-zA-Z+/]{2}==)|(?:[0-9a-zA-Z+/]{3}=))?$/;
const base64url = /^[A-Za-z0-9_-]*$/;
const httpProtocol = /^https?$/;
const e164 = /^\+[1-9]\d{6,14}$/;
const dateSource = `(?:(?:\\d\\d[2468][048]|\\d\\d[13579][26]|\\d\\d0[48]|[02468][048]00|[13579][26]00)-02-29|\\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\\d|30)|(?:02)-(?:0[1-9]|1\\d|2[0-8])))`;
const date$1 = /*@__PURE__*/ new RegExp(`^${dateSource}$`);
function timeSource(args) {
	const hhmm = `(?:[01]\\d|2[0-3]):[0-5]\\d`;
	return typeof args.precision === "number" ? args.precision === -1 ? `${hhmm}` : args.precision === 0 ? `${hhmm}:[0-5]\\d` : `${hhmm}:[0-5]\\d\\.\\d{${args.precision}}` : `${hhmm}(?::[0-5]\\d(?:\\.\\d+)?)?`;
}
function time$1(args) {
	return new RegExp(`^${timeSource(args)}$`);
}
function datetime$1(args) {
	const time = timeSource({ precision: args.precision });
	const opts = ["Z"];
	if (args.local) opts.push("");
	if (args.offset) opts.push(`([+-](?:[01]\\d|2[0-3]):[0-5]\\d)`);
	const timeRegex = `${time}(?:${opts.join("|")})`;
	return new RegExp(`^${dateSource}T(?:${timeRegex})$`);
}
const string$1 = (params) => {
	const regex = params ? `[\\s\\S]{${params?.minimum ?? 0},${params?.maximum ?? ""}}` : `[\\s\\S]*`;
	return new RegExp(`^${regex}$`);
};
const integer = /^-?\d+$/;
const number$1 = /^-?\d+(?:\.\d+)?$/;
const boolean$1 = /^(?:true|false)$/i;
const lowercase = /^[^A-Z]*$/;
const uppercase = /^[^a-z]*$/;
// node_modules/.pnpm/zod@4.4.3/node_modules/zod/v4/core/checks.js
const $ZodCheck = /*@__PURE__*/ $constructor("$ZodCheck", (inst, def) => {
	var _a;
	inst._zod ?? (inst._zod = {});
	inst._zod.def = def;
	(_a = inst._zod).onattach ?? (_a.onattach = []);
});
const numericOriginMap = {
	number: "number",
	bigint: "bigint",
	object: "date"
};
const $ZodCheckLessThan = /*@__PURE__*/ $constructor("$ZodCheckLessThan", (inst, def) => {
	$ZodCheck.init(inst, def);
	const origin = numericOriginMap[typeof def.value];
	inst._zod.onattach.push((inst) => {
		const bag = inst._zod.bag;
		const curr = (def.inclusive ? bag.maximum : bag.exclusiveMaximum) ?? Number.POSITIVE_INFINITY;
		if (def.value < curr) {
			if (def.inclusive) bag.maximum = def.value;
			else bag.exclusiveMaximum = def.value;
		}
	});
	inst._zod.check = (payload) => {
		if (def.inclusive ? payload.value <= def.value : payload.value < def.value) return;
		payload.issues.push({
			origin,
			code: "too_big",
			maximum: typeof def.value === "object" ? def.value.getTime() : def.value,
			input: payload.value,
			inclusive: def.inclusive,
			inst,
			continue: !def.abort
		});
	};
});
const $ZodCheckGreaterThan = /*@__PURE__*/ $constructor("$ZodCheckGreaterThan", (inst, def) => {
	$ZodCheck.init(inst, def);
	const origin = numericOriginMap[typeof def.value];
	inst._zod.onattach.push((inst) => {
		const bag = inst._zod.bag;
		const curr = (def.inclusive ? bag.minimum : bag.exclusiveMinimum) ?? Number.NEGATIVE_INFINITY;
		if (def.value > curr) {
			if (def.inclusive) bag.minimum = def.value;
			else bag.exclusiveMinimum = def.value;
		}
	});
	inst._zod.check = (payload) => {
		if (def.inclusive ? payload.value >= def.value : payload.value > def.value) return;
		payload.issues.push({
			origin,
			code: "too_small",
			minimum: typeof def.value === "object" ? def.value.getTime() : def.value,
			input: payload.value,
			inclusive: def.inclusive,
			inst,
			continue: !def.abort
		});
	};
});
const $ZodCheckMultipleOf = /*@__PURE__*/ $constructor("$ZodCheckMultipleOf", (inst, def) => {
	$ZodCheck.init(inst, def);
	inst._zod.onattach.push((inst) => {
		var _a;
		(_a = inst._zod.bag).multipleOf ?? (_a.multipleOf = def.value);
	});
	inst._zod.check = (payload) => {
		if (typeof payload.value !== typeof def.value) throw new Error("Cannot mix number and bigint in multiple_of check.");
		if (typeof payload.value === "bigint" ? payload.value % def.value === BigInt(0) : floatSafeRemainder(payload.value, def.value) === 0) return;
		payload.issues.push({
			origin: typeof payload.value,
			code: "not_multiple_of",
			divisor: def.value,
			input: payload.value,
			inst,
			continue: !def.abort
		});
	};
});
const $ZodCheckNumberFormat = /*@__PURE__*/ $constructor("$ZodCheckNumberFormat", (inst, def) => {
	$ZodCheck.init(inst, def);
	def.format = def.format || "float64";
	const isInt = def.format?.includes("int");
	const origin = isInt ? "int" : "number";
	const [minimum, maximum] = NUMBER_FORMAT_RANGES[def.format];
	inst._zod.onattach.push((inst) => {
		const bag = inst._zod.bag;
		bag.format = def.format;
		bag.minimum = minimum;
		bag.maximum = maximum;
		if (isInt) bag.pattern = integer;
	});
	inst._zod.check = (payload) => {
		const input = payload.value;
		if (isInt) {
			if (!Number.isInteger(input)) {
				payload.issues.push({
					expected: origin,
					format: def.format,
					code: "invalid_type",
					continue: false,
					input,
					inst
				});
				return;
			}
			if (!Number.isSafeInteger(input)) {
				if (input > 0) payload.issues.push({
					input,
					code: "too_big",
					maximum: Number.MAX_SAFE_INTEGER,
					note: "Integers must be within the safe integer range.",
					inst,
					origin,
					inclusive: true,
					continue: !def.abort
				});
				else payload.issues.push({
					input,
					code: "too_small",
					minimum: Number.MIN_SAFE_INTEGER,
					note: "Integers must be within the safe integer range.",
					inst,
					origin,
					inclusive: true,
					continue: !def.abort
				});
				return;
			}
		}
		if (input < minimum) payload.issues.push({
			origin: "number",
			input,
			code: "too_small",
			minimum,
			inclusive: true,
			inst,
			continue: !def.abort
		});
		if (input > maximum) payload.issues.push({
			origin: "number",
			input,
			code: "too_big",
			maximum,
			inclusive: true,
			inst,
			continue: !def.abort
		});
	};
});
const $ZodCheckMaxLength = /*@__PURE__*/ $constructor("$ZodCheckMaxLength", (inst, def) => {
	var _a;
	$ZodCheck.init(inst, def);
	(_a = inst._zod.def).when ?? (_a.when = (payload) => {
		const val = payload.value;
		return !nullish(val) && val.length !== void 0;
	});
	inst._zod.onattach.push((inst) => {
		const curr = inst._zod.bag.maximum ?? Number.POSITIVE_INFINITY;
		if (def.maximum < curr) inst._zod.bag.maximum = def.maximum;
	});
	inst._zod.check = (payload) => {
		const input = payload.value;
		if (input.length <= def.maximum) return;
		const origin = getLengthableOrigin(input);
		payload.issues.push({
			origin,
			code: "too_big",
			maximum: def.maximum,
			inclusive: true,
			input,
			inst,
			continue: !def.abort
		});
	};
});
const $ZodCheckMinLength = /*@__PURE__*/ $constructor("$ZodCheckMinLength", (inst, def) => {
	var _a;
	$ZodCheck.init(inst, def);
	(_a = inst._zod.def).when ?? (_a.when = (payload) => {
		const val = payload.value;
		return !nullish(val) && val.length !== void 0;
	});
	inst._zod.onattach.push((inst) => {
		const curr = inst._zod.bag.minimum ?? Number.NEGATIVE_INFINITY;
		if (def.minimum > curr) inst._zod.bag.minimum = def.minimum;
	});
	inst._zod.check = (payload) => {
		const input = payload.value;
		if (input.length >= def.minimum) return;
		const origin = getLengthableOrigin(input);
		payload.issues.push({
			origin,
			code: "too_small",
			minimum: def.minimum,
			inclusive: true,
			input,
			inst,
			continue: !def.abort
		});
	};
});
const $ZodCheckLengthEquals = /*@__PURE__*/ $constructor("$ZodCheckLengthEquals", (inst, def) => {
	var _a;
	$ZodCheck.init(inst, def);
	(_a = inst._zod.def).when ?? (_a.when = (payload) => {
		const val = payload.value;
		return !nullish(val) && val.length !== void 0;
	});
	inst._zod.onattach.push((inst) => {
		const bag = inst._zod.bag;
		bag.minimum = def.length;
		bag.maximum = def.length;
		bag.length = def.length;
	});
	inst._zod.check = (payload) => {
		const input = payload.value;
		const length = input.length;
		if (length === def.length) return;
		const origin = getLengthableOrigin(input);
		const tooBig = length > def.length;
		payload.issues.push({
			origin,
			...tooBig ? {
				code: "too_big",
				maximum: def.length
			} : {
				code: "too_small",
				minimum: def.length
			},
			inclusive: true,
			exact: true,
			input: payload.value,
			inst,
			continue: !def.abort
		});
	};
});
const $ZodCheckStringFormat = /*@__PURE__*/ $constructor("$ZodCheckStringFormat", (inst, def) => {
	var _a, _b;
	$ZodCheck.init(inst, def);
	inst._zod.onattach.push((inst) => {
		const bag = inst._zod.bag;
		bag.format = def.format;
		if (def.pattern) {
			bag.patterns ?? (bag.patterns = /* @__PURE__ */ new Set());
			bag.patterns.add(def.pattern);
		}
	});
	if (def.pattern) (_a = inst._zod).check ?? (_a.check = (payload) => {
		def.pattern.lastIndex = 0;
		if (def.pattern.test(payload.value)) return;
		payload.issues.push({
			origin: "string",
			code: "invalid_format",
			format: def.format,
			input: payload.value,
			...def.pattern ? { pattern: def.pattern.toString() } : {},
			inst,
			continue: !def.abort
		});
	});
	else (_b = inst._zod).check ?? (_b.check = () => {});
});
const $ZodCheckRegex = /*@__PURE__*/ $constructor("$ZodCheckRegex", (inst, def) => {
	$ZodCheckStringFormat.init(inst, def);
	inst._zod.check = (payload) => {
		def.pattern.lastIndex = 0;
		if (def.pattern.test(payload.value)) return;
		payload.issues.push({
			origin: "string",
			code: "invalid_format",
			format: "regex",
			input: payload.value,
			pattern: def.pattern.toString(),
			inst,
			continue: !def.abort
		});
	};
});
const $ZodCheckLowerCase = /*@__PURE__*/ $constructor("$ZodCheckLowerCase", (inst, def) => {
	def.pattern ?? (def.pattern = lowercase);
	$ZodCheckStringFormat.init(inst, def);
});
const $ZodCheckUpperCase = /*@__PURE__*/ $constructor("$ZodCheckUpperCase", (inst, def) => {
	def.pattern ?? (def.pattern = uppercase);
	$ZodCheckStringFormat.init(inst, def);
});
const $ZodCheckIncludes = /*@__PURE__*/ $constructor("$ZodCheckIncludes", (inst, def) => {
	$ZodCheck.init(inst, def);
	const escapedRegex = escapeRegex(def.includes);
	const pattern = new RegExp(typeof def.position === "number" ? `^.{${def.position}}${escapedRegex}` : escapedRegex);
	def.pattern = pattern;
	inst._zod.onattach.push((inst) => {
		const bag = inst._zod.bag;
		bag.patterns ?? (bag.patterns = /* @__PURE__ */ new Set());
		bag.patterns.add(pattern);
	});
	inst._zod.check = (payload) => {
		if (payload.value.includes(def.includes, def.position)) return;
		payload.issues.push({
			origin: "string",
			code: "invalid_format",
			format: "includes",
			includes: def.includes,
			input: payload.value,
			inst,
			continue: !def.abort
		});
	};
});
const $ZodCheckStartsWith = /*@__PURE__*/ $constructor("$ZodCheckStartsWith", (inst, def) => {
	$ZodCheck.init(inst, def);
	const pattern = new RegExp(`^${escapeRegex(def.prefix)}.*`);
	def.pattern ?? (def.pattern = pattern);
	inst._zod.onattach.push((inst) => {
		const bag = inst._zod.bag;
		bag.patterns ?? (bag.patterns = /* @__PURE__ */ new Set());
		bag.patterns.add(pattern);
	});
	inst._zod.check = (payload) => {
		if (payload.value.startsWith(def.prefix)) return;
		payload.issues.push({
			origin: "string",
			code: "invalid_format",
			format: "starts_with",
			prefix: def.prefix,
			input: payload.value,
			inst,
			continue: !def.abort
		});
	};
});
const $ZodCheckEndsWith = /*@__PURE__*/ $constructor("$ZodCheckEndsWith", (inst, def) => {
	$ZodCheck.init(inst, def);
	const pattern = new RegExp(`.*${escapeRegex(def.suffix)}$`);
	def.pattern ?? (def.pattern = pattern);
	inst._zod.onattach.push((inst) => {
		const bag = inst._zod.bag;
		bag.patterns ?? (bag.patterns = /* @__PURE__ */ new Set());
		bag.patterns.add(pattern);
	});
	inst._zod.check = (payload) => {
		if (payload.value.endsWith(def.suffix)) return;
		payload.issues.push({
			origin: "string",
			code: "invalid_format",
			format: "ends_with",
			suffix: def.suffix,
			input: payload.value,
			inst,
			continue: !def.abort
		});
	};
});
const $ZodCheckOverwrite = /*@__PURE__*/ $constructor("$ZodCheckOverwrite", (inst, def) => {
	$ZodCheck.init(inst, def);
	inst._zod.check = (payload) => {
		payload.value = def.tx(payload.value);
	};
});
// node_modules/.pnpm/zod@4.4.3/node_modules/zod/v4/core/doc.js
var Doc = class {
	constructor(args = []) {
		this.content = [];
		this.indent = 0;
		if (this) this.args = args;
	}
	indented(fn) {
		this.indent += 1;
		fn(this);
		this.indent -= 1;
	}
	write(arg) {
		if (typeof arg === "function") {
			arg(this, { execution: "sync" });
			arg(this, { execution: "async" });
			return;
		}
		const lines = arg.split("\n").filter((x) => x);
		const minIndent = Math.min(...lines.map((x) => x.length - x.trimStart().length));
		const dedented = lines.map((x) => x.slice(minIndent)).map((x) => " ".repeat(this.indent * 2) + x);
		for (const line of dedented) this.content.push(line);
	}
	compile() {
		const F = Function;
		const args = this?.args;
		const lines = [...(this?.content ?? [``]).map((x) => `  ${x}`)];
		return new F(...args, lines.join("\n"));
	}
};
// node_modules/.pnpm/zod@4.4.3/node_modules/zod/v4/core/versions.js
const version = {
	major: 4,
	minor: 4,
	patch: 3
};
// node_modules/.pnpm/zod@4.4.3/node_modules/zod/v4/core/schemas.js
const $ZodType = /*@__PURE__*/ $constructor("$ZodType", (inst, def) => {
	var _a;
	inst ?? (inst = {});
	inst._zod.def = def;
	inst._zod.bag = inst._zod.bag || {};
	inst._zod.version = version;
	const checks = [...inst._zod.def.checks ?? []];
	if (inst._zod.traits.has("$ZodCheck")) checks.unshift(inst);
	for (const ch of checks) for (const fn of ch._zod.onattach) fn(inst);
	if (checks.length === 0) {
		(_a = inst._zod).deferred ?? (_a.deferred = []);
		inst._zod.deferred?.push(() => {
			inst._zod.run = inst._zod.parse;
		});
	} else {
		const runChecks = (payload, checks, ctx) => {
			let isAborted = aborted(payload);
			let asyncResult;
			for (const ch of checks) {
				if (ch._zod.def.when) {
					if (explicitlyAborted(payload)) continue;
					if (!ch._zod.def.when(payload)) continue;
				} else if (isAborted) continue;
				const currLen = payload.issues.length;
				const _ = ch._zod.check(payload);
				if (_ instanceof Promise && ctx?.async === false) throw new $ZodAsyncError();
				if (asyncResult || _ instanceof Promise) asyncResult = (asyncResult ?? Promise.resolve()).then(async () => {
					await _;
					if (payload.issues.length === currLen) return;
					if (!isAborted) isAborted = aborted(payload, currLen);
				});
				else {
					if (payload.issues.length === currLen) continue;
					if (!isAborted) isAborted = aborted(payload, currLen);
				}
			}
			if (asyncResult) return asyncResult.then(() => {
				return payload;
			});
			return payload;
		};
		const handleCanaryResult = (canary, payload, ctx) => {
			if (aborted(canary)) {
				canary.aborted = true;
				return canary;
			}
			const checkResult = runChecks(payload, checks, ctx);
			if (checkResult instanceof Promise) {
				if (ctx.async === false) throw new $ZodAsyncError();
				return checkResult.then((checkResult) => inst._zod.parse(checkResult, ctx));
			}
			return inst._zod.parse(checkResult, ctx);
		};
		inst._zod.run = (payload, ctx) => {
			if (ctx.skipChecks) return inst._zod.parse(payload, ctx);
			if (ctx.direction === "backward") {
				const canary = inst._zod.parse({
					value: payload.value,
					issues: []
				}, {
					...ctx,
					skipChecks: true
				});
				if (canary instanceof Promise) return canary.then((canary) => {
					return handleCanaryResult(canary, payload, ctx);
				});
				return handleCanaryResult(canary, payload, ctx);
			}
			const result = inst._zod.parse(payload, ctx);
			if (result instanceof Promise) {
				if (ctx.async === false) throw new $ZodAsyncError();
				return result.then((result) => runChecks(result, checks, ctx));
			}
			return runChecks(result, checks, ctx);
		};
	}
	defineLazy(inst, "~standard", () => ({
		validate: (value) => {
			try {
				const r = safeParse$1(inst, value);
				return r.success ? { value: r.data } : { issues: r.error?.issues };
			} catch (_) {
				return safeParseAsync$1(inst, value).then((r) => r.success ? { value: r.data } : { issues: r.error?.issues });
			}
		},
		vendor: "zod",
		version: 1
	}));
});
const $ZodString = /*@__PURE__*/ $constructor("$ZodString", (inst, def) => {
	$ZodType.init(inst, def);
	inst._zod.pattern = [...inst?._zod.bag?.patterns ?? []].pop() ?? string$1(inst._zod.bag);
	inst._zod.parse = (payload, _) => {
		if (def.coerce) try {
			payload.value = String(payload.value);
		} catch (_) {}
		if (typeof payload.value === "string") return payload;
		payload.issues.push({
			expected: "string",
			code: "invalid_type",
			input: payload.value,
			inst
		});
		return payload;
	};
});
const $ZodStringFormat = /*@__PURE__*/ $constructor("$ZodStringFormat", (inst, def) => {
	$ZodCheckStringFormat.init(inst, def);
	$ZodString.init(inst, def);
});
const $ZodGUID = /*@__PURE__*/ $constructor("$ZodGUID", (inst, def) => {
	def.pattern ?? (def.pattern = guid);
	$ZodStringFormat.init(inst, def);
});
const $ZodUUID = /*@__PURE__*/ $constructor("$ZodUUID", (inst, def) => {
	if (def.version) {
		const v = {
			v1: 1,
			v2: 2,
			v3: 3,
			v4: 4,
			v5: 5,
			v6: 6,
			v7: 7,
			v8: 8
		}[def.version];
		if (v === void 0) throw new Error(`Invalid UUID version: "${def.version}"`);
		def.pattern ?? (def.pattern = uuid(v));
	} else def.pattern ?? (def.pattern = uuid());
	$ZodStringFormat.init(inst, def);
});
const $ZodEmail = /*@__PURE__*/ $constructor("$ZodEmail", (inst, def) => {
	def.pattern ?? (def.pattern = email);
	$ZodStringFormat.init(inst, def);
});
const $ZodURL = /*@__PURE__*/ $constructor("$ZodURL", (inst, def) => {
	$ZodStringFormat.init(inst, def);
	inst._zod.check = (payload) => {
		try {
			const trimmed = payload.value.trim();
			if (!def.normalize && def.protocol?.source === httpProtocol.source) {
				if (!/^https?:\/\//i.test(trimmed)) {
					payload.issues.push({
						code: "invalid_format",
						format: "url",
						note: "Invalid URL format",
						input: payload.value,
						inst,
						continue: !def.abort
					});
					return;
				}
			}
			const url = new URL(trimmed);
			if (def.hostname) {
				def.hostname.lastIndex = 0;
				if (!def.hostname.test(url.hostname)) payload.issues.push({
					code: "invalid_format",
					format: "url",
					note: "Invalid hostname",
					pattern: def.hostname.source,
					input: payload.value,
					inst,
					continue: !def.abort
				});
			}
			if (def.protocol) {
				def.protocol.lastIndex = 0;
				if (!def.protocol.test(url.protocol.endsWith(":") ? url.protocol.slice(0, -1) : url.protocol)) payload.issues.push({
					code: "invalid_format",
					format: "url",
					note: "Invalid protocol",
					pattern: def.protocol.source,
					input: payload.value,
					inst,
					continue: !def.abort
				});
			}
			if (def.normalize) payload.value = url.href;
			else payload.value = trimmed;
			return;
		} catch (_) {
			payload.issues.push({
				code: "invalid_format",
				format: "url",
				input: payload.value,
				inst,
				continue: !def.abort
			});
		}
	};
});
const $ZodEmoji = /*@__PURE__*/ $constructor("$ZodEmoji", (inst, def) => {
	def.pattern ?? (def.pattern = emoji());
	$ZodStringFormat.init(inst, def);
});
const $ZodNanoID = /*@__PURE__*/ $constructor("$ZodNanoID", (inst, def) => {
	def.pattern ?? (def.pattern = nanoid);
	$ZodStringFormat.init(inst, def);
});
/**
* @deprecated CUID v1 is deprecated by its authors due to information leakage
* (timestamps embedded in the id). Use {@link $ZodCUID2} instead.
* See https://github.com/paralleldrive/cuid.
*/
const $ZodCUID = /*@__PURE__*/ $constructor("$ZodCUID", (inst, def) => {
	def.pattern ?? (def.pattern = cuid);
	$ZodStringFormat.init(inst, def);
});
const $ZodCUID2 = /*@__PURE__*/ $constructor("$ZodCUID2", (inst, def) => {
	def.pattern ?? (def.pattern = cuid2);
	$ZodStringFormat.init(inst, def);
});
const $ZodULID = /*@__PURE__*/ $constructor("$ZodULID", (inst, def) => {
	def.pattern ?? (def.pattern = ulid);
	$ZodStringFormat.init(inst, def);
});
const $ZodXID = /*@__PURE__*/ $constructor("$ZodXID", (inst, def) => {
	def.pattern ?? (def.pattern = xid);
	$ZodStringFormat.init(inst, def);
});
const $ZodKSUID = /*@__PURE__*/ $constructor("$ZodKSUID", (inst, def) => {
	def.pattern ?? (def.pattern = ksuid);
	$ZodStringFormat.init(inst, def);
});
const $ZodISODateTime = /*@__PURE__*/ $constructor("$ZodISODateTime", (inst, def) => {
	def.pattern ?? (def.pattern = datetime$1(def));
	$ZodStringFormat.init(inst, def);
});
const $ZodISODate = /*@__PURE__*/ $constructor("$ZodISODate", (inst, def) => {
	def.pattern ?? (def.pattern = date$1);
	$ZodStringFormat.init(inst, def);
});
const $ZodISOTime = /*@__PURE__*/ $constructor("$ZodISOTime", (inst, def) => {
	def.pattern ?? (def.pattern = time$1(def));
	$ZodStringFormat.init(inst, def);
});
const $ZodISODuration = /*@__PURE__*/ $constructor("$ZodISODuration", (inst, def) => {
	def.pattern ?? (def.pattern = duration$1);
	$ZodStringFormat.init(inst, def);
});
const $ZodIPv4 = /*@__PURE__*/ $constructor("$ZodIPv4", (inst, def) => {
	def.pattern ?? (def.pattern = ipv4);
	$ZodStringFormat.init(inst, def);
	inst._zod.bag.format = `ipv4`;
});
const $ZodIPv6 = /*@__PURE__*/ $constructor("$ZodIPv6", (inst, def) => {
	def.pattern ?? (def.pattern = ipv6);
	$ZodStringFormat.init(inst, def);
	inst._zod.bag.format = `ipv6`;
	inst._zod.check = (payload) => {
		try {
			new URL(`http://[${payload.value}]`);
		} catch {
			payload.issues.push({
				code: "invalid_format",
				format: "ipv6",
				input: payload.value,
				inst,
				continue: !def.abort
			});
		}
	};
});
const $ZodCIDRv4 = /*@__PURE__*/ $constructor("$ZodCIDRv4", (inst, def) => {
	def.pattern ?? (def.pattern = cidrv4);
	$ZodStringFormat.init(inst, def);
});
const $ZodCIDRv6 = /*@__PURE__*/ $constructor("$ZodCIDRv6", (inst, def) => {
	def.pattern ?? (def.pattern = cidrv6);
	$ZodStringFormat.init(inst, def);
	inst._zod.check = (payload) => {
		const parts = payload.value.split("/");
		try {
			if (parts.length !== 2) throw new Error();
			const [address, prefix] = parts;
			if (!prefix) throw new Error();
			const prefixNum = Number(prefix);
			if (`${prefixNum}` !== prefix) throw new Error();
			if (prefixNum < 0 || prefixNum > 128) throw new Error();
			new URL(`http://[${address}]`);
		} catch {
			payload.issues.push({
				code: "invalid_format",
				format: "cidrv6",
				input: payload.value,
				inst,
				continue: !def.abort
			});
		}
	};
});
function isValidBase64(data) {
	if (data === "") return true;
	if (/\s/.test(data)) return false;
	if (data.length % 4 !== 0) return false;
	try {
		atob(data);
		return true;
	} catch {
		return false;
	}
}
const $ZodBase64 = /*@__PURE__*/ $constructor("$ZodBase64", (inst, def) => {
	def.pattern ?? (def.pattern = base64);
	$ZodStringFormat.init(inst, def);
	inst._zod.bag.contentEncoding = "base64";
	inst._zod.check = (payload) => {
		if (isValidBase64(payload.value)) return;
		payload.issues.push({
			code: "invalid_format",
			format: "base64",
			input: payload.value,
			inst,
			continue: !def.abort
		});
	};
});
function isValidBase64URL(data) {
	if (!base64url.test(data)) return false;
	const base64 = data.replace(/[-_]/g, (c) => c === "-" ? "+" : "/");
	return isValidBase64(base64.padEnd(Math.ceil(base64.length / 4) * 4, "="));
}
const $ZodBase64URL = /*@__PURE__*/ $constructor("$ZodBase64URL", (inst, def) => {
	def.pattern ?? (def.pattern = base64url);
	$ZodStringFormat.init(inst, def);
	inst._zod.bag.contentEncoding = "base64url";
	inst._zod.check = (payload) => {
		if (isValidBase64URL(payload.value)) return;
		payload.issues.push({
			code: "invalid_format",
			format: "base64url",
			input: payload.value,
			inst,
			continue: !def.abort
		});
	};
});
const $ZodE164 = /*@__PURE__*/ $constructor("$ZodE164", (inst, def) => {
	def.pattern ?? (def.pattern = e164);
	$ZodStringFormat.init(inst, def);
});
function isValidJWT(token, algorithm = null) {
	try {
		const tokensParts = token.split(".");
		if (tokensParts.length !== 3) return false;
		const [header] = tokensParts;
		if (!header) return false;
		const parsedHeader = JSON.parse(atob(header));
		if ("typ" in parsedHeader && parsedHeader?.typ !== "JWT") return false;
		if (!parsedHeader.alg) return false;
		if (algorithm && (!("alg" in parsedHeader) || parsedHeader.alg !== algorithm)) return false;
		return true;
	} catch {
		return false;
	}
}
const $ZodJWT = /*@__PURE__*/ $constructor("$ZodJWT", (inst, def) => {
	$ZodStringFormat.init(inst, def);
	inst._zod.check = (payload) => {
		if (isValidJWT(payload.value, def.alg)) return;
		payload.issues.push({
			code: "invalid_format",
			format: "jwt",
			input: payload.value,
			inst,
			continue: !def.abort
		});
	};
});
const $ZodNumber = /*@__PURE__*/ $constructor("$ZodNumber", (inst, def) => {
	$ZodType.init(inst, def);
	inst._zod.pattern = inst._zod.bag.pattern ?? number$1;
	inst._zod.parse = (payload, _ctx) => {
		if (def.coerce) try {
			payload.value = Number(payload.value);
		} catch (_) {}
		const input = payload.value;
		if (typeof input === "number" && !Number.isNaN(input) && Number.isFinite(input)) return payload;
		const received = typeof input === "number" ? Number.isNaN(input) ? "NaN" : !Number.isFinite(input) ? "Infinity" : void 0 : void 0;
		payload.issues.push({
			expected: "number",
			code: "invalid_type",
			input,
			inst,
			...received ? { received } : {}
		});
		return payload;
	};
});
const $ZodNumberFormat = /*@__PURE__*/ $constructor("$ZodNumberFormat", (inst, def) => {
	$ZodCheckNumberFormat.init(inst, def);
	$ZodNumber.init(inst, def);
});
const $ZodBoolean = /*@__PURE__*/ $constructor("$ZodBoolean", (inst, def) => {
	$ZodType.init(inst, def);
	inst._zod.pattern = boolean$1;
	inst._zod.parse = (payload, _ctx) => {
		if (def.coerce) try {
			payload.value = Boolean(payload.value);
		} catch (_) {}
		const input = payload.value;
		if (typeof input === "boolean") return payload;
		payload.issues.push({
			expected: "boolean",
			code: "invalid_type",
			input,
			inst
		});
		return payload;
	};
});
const $ZodUnknown = /*@__PURE__*/ $constructor("$ZodUnknown", (inst, def) => {
	$ZodType.init(inst, def);
	inst._zod.parse = (payload) => payload;
});
const $ZodNever = /*@__PURE__*/ $constructor("$ZodNever", (inst, def) => {
	$ZodType.init(inst, def);
	inst._zod.parse = (payload, _ctx) => {
		payload.issues.push({
			expected: "never",
			code: "invalid_type",
			input: payload.value,
			inst
		});
		return payload;
	};
});
function handleArrayResult(result, final, index) {
	if (result.issues.length) final.issues.push(...prefixIssues(index, result.issues));
	final.value[index] = result.value;
}
const $ZodArray = /*@__PURE__*/ $constructor("$ZodArray", (inst, def) => {
	$ZodType.init(inst, def);
	inst._zod.parse = (payload, ctx) => {
		const input = payload.value;
		if (!Array.isArray(input)) {
			payload.issues.push({
				expected: "array",
				code: "invalid_type",
				input,
				inst
			});
			return payload;
		}
		payload.value = Array(input.length);
		const proms = [];
		for (let i = 0; i < input.length; i++) {
			const item = input[i];
			const result = def.element._zod.run({
				value: item,
				issues: []
			}, ctx);
			if (result instanceof Promise) proms.push(result.then((result) => handleArrayResult(result, payload, i)));
			else handleArrayResult(result, payload, i);
		}
		if (proms.length) return Promise.all(proms).then(() => payload);
		return payload;
	};
});
function handlePropertyResult(result, final, key, input, isOptionalIn, isOptionalOut) {
	const isPresent = key in input;
	if (result.issues.length) {
		if (isOptionalIn && isOptionalOut && !isPresent) return;
		final.issues.push(...prefixIssues(key, result.issues));
	}
	if (!isPresent && !isOptionalIn) {
		if (!result.issues.length) final.issues.push({
			code: "invalid_type",
			expected: "nonoptional",
			input: void 0,
			path: [key]
		});
		return;
	}
	if (result.value === void 0) {
		if (isPresent) final.value[key] = void 0;
	} else final.value[key] = result.value;
}
function normalizeDef(def) {
	const keys = Object.keys(def.shape);
	for (const k of keys) if (!def.shape?.[k]?._zod?.traits?.has("$ZodType")) throw new Error(`Invalid element at key "${k}": expected a Zod schema`);
	const okeys = optionalKeys(def.shape);
	return {
		...def,
		keys,
		keySet: new Set(keys),
		numKeys: keys.length,
		optionalKeys: new Set(okeys)
	};
}
function handleCatchall(proms, input, payload, ctx, def, inst) {
	const unrecognized = [];
	const keySet = def.keySet;
	const _catchall = def.catchall._zod;
	const t = _catchall.def.type;
	const isOptionalIn = _catchall.optin === "optional";
	const isOptionalOut = _catchall.optout === "optional";
	for (const key in input) {
		if (key === "__proto__") continue;
		if (keySet.has(key)) continue;
		if (t === "never") {
			unrecognized.push(key);
			continue;
		}
		const r = _catchall.run({
			value: input[key],
			issues: []
		}, ctx);
		if (r instanceof Promise) proms.push(r.then((r) => handlePropertyResult(r, payload, key, input, isOptionalIn, isOptionalOut)));
		else handlePropertyResult(r, payload, key, input, isOptionalIn, isOptionalOut);
	}
	if (unrecognized.length) payload.issues.push({
		code: "unrecognized_keys",
		keys: unrecognized,
		input,
		inst
	});
	if (!proms.length) return payload;
	return Promise.all(proms).then(() => {
		return payload;
	});
}
const $ZodObject = /*@__PURE__*/ $constructor("$ZodObject", (inst, def) => {
	$ZodType.init(inst, def);
	if (!Object.getOwnPropertyDescriptor(def, "shape")?.get) {
		const sh = def.shape;
		Object.defineProperty(def, "shape", { get: () => {
			const newSh = { ...sh };
			Object.defineProperty(def, "shape", { value: newSh });
			return newSh;
		} });
	}
	const _normalized = cached(() => normalizeDef(def));
	defineLazy(inst._zod, "propValues", () => {
		const shape = def.shape;
		const propValues = {};
		for (const key in shape) {
			const field = shape[key]._zod;
			if (field.values) {
				propValues[key] ?? (propValues[key] = /* @__PURE__ */ new Set());
				for (const v of field.values) propValues[key].add(v);
			}
		}
		return propValues;
	});
	const isObject$1 = isObject;
	const catchall = def.catchall;
	let value;
	inst._zod.parse = (payload, ctx) => {
		value ?? (value = _normalized.value);
		const input = payload.value;
		if (!isObject$1(input)) {
			payload.issues.push({
				expected: "object",
				code: "invalid_type",
				input,
				inst
			});
			return payload;
		}
		payload.value = {};
		const proms = [];
		const shape = value.shape;
		for (const key of value.keys) {
			const el = shape[key];
			const isOptionalIn = el._zod.optin === "optional";
			const isOptionalOut = el._zod.optout === "optional";
			const r = el._zod.run({
				value: input[key],
				issues: []
			}, ctx);
			if (r instanceof Promise) proms.push(r.then((r) => handlePropertyResult(r, payload, key, input, isOptionalIn, isOptionalOut)));
			else handlePropertyResult(r, payload, key, input, isOptionalIn, isOptionalOut);
		}
		if (!catchall) return proms.length ? Promise.all(proms).then(() => payload) : payload;
		return handleCatchall(proms, input, payload, ctx, _normalized.value, inst);
	};
});
const $ZodObjectJIT = /*@__PURE__*/ $constructor("$ZodObjectJIT", (inst, def) => {
	$ZodObject.init(inst, def);
	const superParse = inst._zod.parse;
	const _normalized = cached(() => normalizeDef(def));
	const generateFastpass = (shape) => {
		const doc = new Doc([
			"shape",
			"payload",
			"ctx"
		]);
		const normalized = _normalized.value;
		const parseStr = (key) => {
			const k = esc(key);
			return `shape[${k}]._zod.run({ value: input[${k}], issues: [] }, ctx)`;
		};
		doc.write(`const input = payload.value;`);
		const ids = Object.create(null);
		let counter = 0;
		for (const key of normalized.keys) ids[key] = `key_${counter++}`;
		doc.write(`const newResult = {};`);
		for (const key of normalized.keys) {
			const id = ids[key];
			const k = esc(key);
			const schema = shape[key];
			const isOptionalIn = schema?._zod?.optin === "optional";
			const isOptionalOut = schema?._zod?.optout === "optional";
			doc.write(`const ${id} = ${parseStr(key)};`);
			if (isOptionalIn && isOptionalOut) doc.write(`
        if (${id}.issues.length) {
          if (${k} in input) {
            payload.issues = payload.issues.concat(${id}.issues.map(iss => ({
              ...iss,
              path: iss.path ? [${k}, ...iss.path] : [${k}]
            })));
          }
        }
        
        if (${id}.value === undefined) {
          if (${k} in input) {
            newResult[${k}] = undefined;
          }
        } else {
          newResult[${k}] = ${id}.value;
        }
        
      `);
			else if (!isOptionalIn) doc.write(`
        const ${id}_present = ${k} in input;
        if (${id}.issues.length) {
          payload.issues = payload.issues.concat(${id}.issues.map(iss => ({
            ...iss,
            path: iss.path ? [${k}, ...iss.path] : [${k}]
          })));
        }
        if (!${id}_present && !${id}.issues.length) {
          payload.issues.push({
            code: "invalid_type",
            expected: "nonoptional",
            input: undefined,
            path: [${k}]
          });
        }

        if (${id}_present) {
          if (${id}.value === undefined) {
            newResult[${k}] = undefined;
          } else {
            newResult[${k}] = ${id}.value;
          }
        }

      `);
			else doc.write(`
        if (${id}.issues.length) {
          payload.issues = payload.issues.concat(${id}.issues.map(iss => ({
            ...iss,
            path: iss.path ? [${k}, ...iss.path] : [${k}]
          })));
        }
        
        if (${id}.value === undefined) {
          if (${k} in input) {
            newResult[${k}] = undefined;
          }
        } else {
          newResult[${k}] = ${id}.value;
        }
        
      `);
		}
		doc.write(`payload.value = newResult;`);
		doc.write(`return payload;`);
		const fn = doc.compile();
		return (payload, ctx) => fn(shape, payload, ctx);
	};
	let fastpass;
	const isObject$2 = isObject;
	const jit = !globalConfig.jitless;
	const fastEnabled = jit && allowsEval.value;
	const catchall = def.catchall;
	let value;
	inst._zod.parse = (payload, ctx) => {
		value ?? (value = _normalized.value);
		const input = payload.value;
		if (!isObject$2(input)) {
			payload.issues.push({
				expected: "object",
				code: "invalid_type",
				input,
				inst
			});
			return payload;
		}
		if (jit && fastEnabled && ctx?.async === false && ctx.jitless !== true) {
			if (!fastpass) fastpass = generateFastpass(def.shape);
			payload = fastpass(payload, ctx);
			if (!catchall) return payload;
			return handleCatchall([], input, payload, ctx, value, inst);
		}
		return superParse(payload, ctx);
	};
});
function handleUnionResults(results, final, inst, ctx) {
	for (const result of results) if (result.issues.length === 0) {
		final.value = result.value;
		return final;
	}
	const nonaborted = results.filter((r) => !aborted(r));
	if (nonaborted.length === 1) {
		final.value = nonaborted[0].value;
		return nonaborted[0];
	}
	final.issues.push({
		code: "invalid_union",
		input: final.value,
		inst,
		errors: results.map((result) => result.issues.map((iss) => finalizeIssue(iss, ctx, config())))
	});
	return final;
}
const $ZodUnion = /*@__PURE__*/ $constructor("$ZodUnion", (inst, def) => {
	$ZodType.init(inst, def);
	defineLazy(inst._zod, "optin", () => def.options.some((o) => o._zod.optin === "optional") ? "optional" : void 0);
	defineLazy(inst._zod, "optout", () => def.options.some((o) => o._zod.optout === "optional") ? "optional" : void 0);
	defineLazy(inst._zod, "values", () => {
		if (def.options.every((o) => o._zod.values)) return new Set(def.options.flatMap((option) => Array.from(option._zod.values)));
	});
	defineLazy(inst._zod, "pattern", () => {
		if (def.options.every((o) => o._zod.pattern)) {
			const patterns = def.options.map((o) => o._zod.pattern);
			return new RegExp(`^(${patterns.map((p) => cleanRegex(p.source)).join("|")})$`);
		}
	});
	const first = def.options.length === 1 ? def.options[0]._zod.run : null;
	inst._zod.parse = (payload, ctx) => {
		if (first) return first(payload, ctx);
		let async = false;
		const results = [];
		for (const option of def.options) {
			const result = option._zod.run({
				value: payload.value,
				issues: []
			}, ctx);
			if (result instanceof Promise) {
				results.push(result);
				async = true;
			} else {
				if (result.issues.length === 0) return result;
				results.push(result);
			}
		}
		if (!async) return handleUnionResults(results, payload, inst, ctx);
		return Promise.all(results).then((results) => {
			return handleUnionResults(results, payload, inst, ctx);
		});
	};
});
const $ZodIntersection = /*@__PURE__*/ $constructor("$ZodIntersection", (inst, def) => {
	$ZodType.init(inst, def);
	inst._zod.parse = (payload, ctx) => {
		const input = payload.value;
		const left = def.left._zod.run({
			value: input,
			issues: []
		}, ctx);
		const right = def.right._zod.run({
			value: input,
			issues: []
		}, ctx);
		if (left instanceof Promise || right instanceof Promise) return Promise.all([left, right]).then(([left, right]) => {
			return handleIntersectionResults(payload, left, right);
		});
		return handleIntersectionResults(payload, left, right);
	};
});
function mergeValues(a, b) {
	if (a === b) return {
		valid: true,
		data: a
	};
	if (a instanceof Date && b instanceof Date && +a === +b) return {
		valid: true,
		data: a
	};
	if (isPlainObject(a) && isPlainObject(b)) {
		const bKeys = Object.keys(b);
		const sharedKeys = Object.keys(a).filter((key) => bKeys.indexOf(key) !== -1);
		const newObj = {
			...a,
			...b
		};
		for (const key of sharedKeys) {
			const sharedValue = mergeValues(a[key], b[key]);
			if (!sharedValue.valid) return {
				valid: false,
				mergeErrorPath: [key, ...sharedValue.mergeErrorPath]
			};
			newObj[key] = sharedValue.data;
		}
		return {
			valid: true,
			data: newObj
		};
	}
	if (Array.isArray(a) && Array.isArray(b)) {
		if (a.length !== b.length) return {
			valid: false,
			mergeErrorPath: []
		};
		const newArray = [];
		for (let index = 0; index < a.length; index++) {
			const itemA = a[index];
			const itemB = b[index];
			const sharedValue = mergeValues(itemA, itemB);
			if (!sharedValue.valid) return {
				valid: false,
				mergeErrorPath: [index, ...sharedValue.mergeErrorPath]
			};
			newArray.push(sharedValue.data);
		}
		return {
			valid: true,
			data: newArray
		};
	}
	return {
		valid: false,
		mergeErrorPath: []
	};
}
function handleIntersectionResults(result, left, right) {
	const unrecKeys = /* @__PURE__ */ new Map();
	let unrecIssue;
	for (const iss of left.issues) if (iss.code === "unrecognized_keys") {
		unrecIssue ?? (unrecIssue = iss);
		for (const k of iss.keys) {
			if (!unrecKeys.has(k)) unrecKeys.set(k, {});
			unrecKeys.get(k).l = true;
		}
	} else result.issues.push(iss);
	for (const iss of right.issues) if (iss.code === "unrecognized_keys") for (const k of iss.keys) {
		if (!unrecKeys.has(k)) unrecKeys.set(k, {});
		unrecKeys.get(k).r = true;
	}
	else result.issues.push(iss);
	const bothKeys = [...unrecKeys].filter(([, f]) => f.l && f.r).map(([k]) => k);
	if (bothKeys.length && unrecIssue) result.issues.push({
		...unrecIssue,
		keys: bothKeys
	});
	if (aborted(result)) return result;
	const merged = mergeValues(left.value, right.value);
	if (!merged.valid) throw new Error(`Unmergable intersection. Error path: ${JSON.stringify(merged.mergeErrorPath)}`);
	result.value = merged.data;
	return result;
}
const $ZodRecord = /*@__PURE__*/ $constructor("$ZodRecord", (inst, def) => {
	$ZodType.init(inst, def);
	inst._zod.parse = (payload, ctx) => {
		const input = payload.value;
		if (!isPlainObject(input)) {
			payload.issues.push({
				expected: "record",
				code: "invalid_type",
				input,
				inst
			});
			return payload;
		}
		const proms = [];
		const values = def.keyType._zod.values;
		if (values) {
			payload.value = {};
			const recordKeys = /* @__PURE__ */ new Set();
			for (const key of values) if (typeof key === "string" || typeof key === "number" || typeof key === "symbol") {
				recordKeys.add(typeof key === "number" ? key.toString() : key);
				const keyResult = def.keyType._zod.run({
					value: key,
					issues: []
				}, ctx);
				if (keyResult instanceof Promise) throw new Error("Async schemas not supported in object keys currently");
				if (keyResult.issues.length) {
					payload.issues.push({
						code: "invalid_key",
						origin: "record",
						issues: keyResult.issues.map((iss) => finalizeIssue(iss, ctx, config())),
						input: key,
						path: [key],
						inst
					});
					continue;
				}
				const outKey = keyResult.value;
				const result = def.valueType._zod.run({
					value: input[key],
					issues: []
				}, ctx);
				if (result instanceof Promise) proms.push(result.then((result) => {
					if (result.issues.length) payload.issues.push(...prefixIssues(key, result.issues));
					payload.value[outKey] = result.value;
				}));
				else {
					if (result.issues.length) payload.issues.push(...prefixIssues(key, result.issues));
					payload.value[outKey] = result.value;
				}
			}
			let unrecognized;
			for (const key in input) if (!recordKeys.has(key)) {
				unrecognized = unrecognized ?? [];
				unrecognized.push(key);
			}
			if (unrecognized && unrecognized.length > 0) payload.issues.push({
				code: "unrecognized_keys",
				input,
				inst,
				keys: unrecognized
			});
		} else {
			payload.value = {};
			for (const key of Reflect.ownKeys(input)) {
				if (key === "__proto__") continue;
				if (!Object.prototype.propertyIsEnumerable.call(input, key)) continue;
				let keyResult = def.keyType._zod.run({
					value: key,
					issues: []
				}, ctx);
				if (keyResult instanceof Promise) throw new Error("Async schemas not supported in object keys currently");
				if (typeof key === "string" && number$1.test(key) && keyResult.issues.length) {
					const retryResult = def.keyType._zod.run({
						value: Number(key),
						issues: []
					}, ctx);
					if (retryResult instanceof Promise) throw new Error("Async schemas not supported in object keys currently");
					if (retryResult.issues.length === 0) keyResult = retryResult;
				}
				if (keyResult.issues.length) {
					if (def.mode === "loose") payload.value[key] = input[key];
					else payload.issues.push({
						code: "invalid_key",
						origin: "record",
						issues: keyResult.issues.map((iss) => finalizeIssue(iss, ctx, config())),
						input: key,
						path: [key],
						inst
					});
					continue;
				}
				const result = def.valueType._zod.run({
					value: input[key],
					issues: []
				}, ctx);
				if (result instanceof Promise) proms.push(result.then((result) => {
					if (result.issues.length) payload.issues.push(...prefixIssues(key, result.issues));
					payload.value[keyResult.value] = result.value;
				}));
				else {
					if (result.issues.length) payload.issues.push(...prefixIssues(key, result.issues));
					payload.value[keyResult.value] = result.value;
				}
			}
		}
		if (proms.length) return Promise.all(proms).then(() => payload);
		return payload;
	};
});
const $ZodEnum = /*@__PURE__*/ $constructor("$ZodEnum", (inst, def) => {
	$ZodType.init(inst, def);
	const values = getEnumValues(def.entries);
	const valuesSet = new Set(values);
	inst._zod.values = valuesSet;
	inst._zod.pattern = new RegExp(`^(${values.filter((k) => propertyKeyTypes.has(typeof k)).map((o) => typeof o === "string" ? escapeRegex(o) : o.toString()).join("|")})$`);
	inst._zod.parse = (payload, _ctx) => {
		const input = payload.value;
		if (valuesSet.has(input)) return payload;
		payload.issues.push({
			code: "invalid_value",
			values,
			input,
			inst
		});
		return payload;
	};
});
const $ZodTransform = /*@__PURE__*/ $constructor("$ZodTransform", (inst, def) => {
	$ZodType.init(inst, def);
	inst._zod.optin = "optional";
	inst._zod.parse = (payload, ctx) => {
		if (ctx.direction === "backward") throw new $ZodEncodeError(inst.constructor.name);
		const _out = def.transform(payload.value, payload);
		if (ctx.async) return (_out instanceof Promise ? _out : Promise.resolve(_out)).then((output) => {
			payload.value = output;
			payload.fallback = true;
			return payload;
		});
		if (_out instanceof Promise) throw new $ZodAsyncError();
		payload.value = _out;
		payload.fallback = true;
		return payload;
	};
});
function handleOptionalResult(result, input) {
	if (input === void 0 && (result.issues.length || result.fallback)) return {
		issues: [],
		value: void 0
	};
	return result;
}
const $ZodOptional = /*@__PURE__*/ $constructor("$ZodOptional", (inst, def) => {
	$ZodType.init(inst, def);
	inst._zod.optin = "optional";
	inst._zod.optout = "optional";
	defineLazy(inst._zod, "values", () => {
		return def.innerType._zod.values ? /* @__PURE__ */ new Set([...def.innerType._zod.values, void 0]) : void 0;
	});
	defineLazy(inst._zod, "pattern", () => {
		const pattern = def.innerType._zod.pattern;
		return pattern ? new RegExp(`^(${cleanRegex(pattern.source)})?$`) : void 0;
	});
	inst._zod.parse = (payload, ctx) => {
		if (def.innerType._zod.optin === "optional") {
			const input = payload.value;
			const result = def.innerType._zod.run(payload, ctx);
			if (result instanceof Promise) return result.then((r) => handleOptionalResult(r, input));
			return handleOptionalResult(result, input);
		}
		if (payload.value === void 0) return payload;
		return def.innerType._zod.run(payload, ctx);
	};
});
const $ZodExactOptional = /*@__PURE__*/ $constructor("$ZodExactOptional", (inst, def) => {
	$ZodOptional.init(inst, def);
	defineLazy(inst._zod, "values", () => def.innerType._zod.values);
	defineLazy(inst._zod, "pattern", () => def.innerType._zod.pattern);
	inst._zod.parse = (payload, ctx) => {
		return def.innerType._zod.run(payload, ctx);
	};
});
const $ZodNullable = /*@__PURE__*/ $constructor("$ZodNullable", (inst, def) => {
	$ZodType.init(inst, def);
	defineLazy(inst._zod, "optin", () => def.innerType._zod.optin);
	defineLazy(inst._zod, "optout", () => def.innerType._zod.optout);
	defineLazy(inst._zod, "pattern", () => {
		const pattern = def.innerType._zod.pattern;
		return pattern ? new RegExp(`^(${cleanRegex(pattern.source)}|null)$`) : void 0;
	});
	defineLazy(inst._zod, "values", () => {
		return def.innerType._zod.values ? /* @__PURE__ */ new Set([...def.innerType._zod.values, null]) : void 0;
	});
	inst._zod.parse = (payload, ctx) => {
		if (payload.value === null) return payload;
		return def.innerType._zod.run(payload, ctx);
	};
});
const $ZodDefault = /*@__PURE__*/ $constructor("$ZodDefault", (inst, def) => {
	$ZodType.init(inst, def);
	inst._zod.optin = "optional";
	defineLazy(inst._zod, "values", () => def.innerType._zod.values);
	inst._zod.parse = (payload, ctx) => {
		if (ctx.direction === "backward") return def.innerType._zod.run(payload, ctx);
		if (payload.value === void 0) {
			payload.value = def.defaultValue;
			/**
			* $ZodDefault returns the default value immediately in forward direction.
			* It doesn't pass the default value into the validator ("prefault"). There's no reason to pass the default value through validation. The validity of the default is enforced by TypeScript statically. Otherwise, it's the responsibility of the user to ensure the default is valid. In the case of pipes with divergent in/out types, you can specify the default on the `in` schema of your ZodPipe to set a "prefault" for the pipe.   */
			return payload;
		}
		const result = def.innerType._zod.run(payload, ctx);
		if (result instanceof Promise) return result.then((result) => handleDefaultResult(result, def));
		return handleDefaultResult(result, def);
	};
});
function handleDefaultResult(payload, def) {
	if (payload.value === void 0) payload.value = def.defaultValue;
	return payload;
}
const $ZodPrefault = /*@__PURE__*/ $constructor("$ZodPrefault", (inst, def) => {
	$ZodType.init(inst, def);
	inst._zod.optin = "optional";
	defineLazy(inst._zod, "values", () => def.innerType._zod.values);
	inst._zod.parse = (payload, ctx) => {
		if (ctx.direction === "backward") return def.innerType._zod.run(payload, ctx);
		if (payload.value === void 0) payload.value = def.defaultValue;
		return def.innerType._zod.run(payload, ctx);
	};
});
const $ZodNonOptional = /*@__PURE__*/ $constructor("$ZodNonOptional", (inst, def) => {
	$ZodType.init(inst, def);
	defineLazy(inst._zod, "values", () => {
		const v = def.innerType._zod.values;
		return v ? new Set([...v].filter((x) => x !== void 0)) : void 0;
	});
	inst._zod.parse = (payload, ctx) => {
		const result = def.innerType._zod.run(payload, ctx);
		if (result instanceof Promise) return result.then((result) => handleNonOptionalResult(result, inst));
		return handleNonOptionalResult(result, inst);
	};
});
function handleNonOptionalResult(payload, inst) {
	if (!payload.issues.length && payload.value === void 0) payload.issues.push({
		code: "invalid_type",
		expected: "nonoptional",
		input: payload.value,
		inst
	});
	return payload;
}
const $ZodCatch = /*@__PURE__*/ $constructor("$ZodCatch", (inst, def) => {
	$ZodType.init(inst, def);
	inst._zod.optin = "optional";
	defineLazy(inst._zod, "optout", () => def.innerType._zod.optout);
	defineLazy(inst._zod, "values", () => def.innerType._zod.values);
	inst._zod.parse = (payload, ctx) => {
		if (ctx.direction === "backward") return def.innerType._zod.run(payload, ctx);
		const result = def.innerType._zod.run(payload, ctx);
		if (result instanceof Promise) return result.then((result) => {
			payload.value = result.value;
			if (result.issues.length) {
				payload.value = def.catchValue({
					...payload,
					error: { issues: result.issues.map((iss) => finalizeIssue(iss, ctx, config())) },
					input: payload.value
				});
				payload.issues = [];
				payload.fallback = true;
			}
			return payload;
		});
		payload.value = result.value;
		if (result.issues.length) {
			payload.value = def.catchValue({
				...payload,
				error: { issues: result.issues.map((iss) => finalizeIssue(iss, ctx, config())) },
				input: payload.value
			});
			payload.issues = [];
			payload.fallback = true;
		}
		return payload;
	};
});
const $ZodPipe = /*@__PURE__*/ $constructor("$ZodPipe", (inst, def) => {
	$ZodType.init(inst, def);
	defineLazy(inst._zod, "values", () => def.in._zod.values);
	defineLazy(inst._zod, "optin", () => def.in._zod.optin);
	defineLazy(inst._zod, "optout", () => def.out._zod.optout);
	defineLazy(inst._zod, "propValues", () => def.in._zod.propValues);
	inst._zod.parse = (payload, ctx) => {
		if (ctx.direction === "backward") {
			const right = def.out._zod.run(payload, ctx);
			if (right instanceof Promise) return right.then((right) => handlePipeResult(right, def.in, ctx));
			return handlePipeResult(right, def.in, ctx);
		}
		const left = def.in._zod.run(payload, ctx);
		if (left instanceof Promise) return left.then((left) => handlePipeResult(left, def.out, ctx));
		return handlePipeResult(left, def.out, ctx);
	};
});
function handlePipeResult(left, next, ctx) {
	if (left.issues.length) {
		left.aborted = true;
		return left;
	}
	return next._zod.run({
		value: left.value,
		issues: left.issues,
		fallback: left.fallback
	}, ctx);
}
const $ZodReadonly = /*@__PURE__*/ $constructor("$ZodReadonly", (inst, def) => {
	$ZodType.init(inst, def);
	defineLazy(inst._zod, "propValues", () => def.innerType._zod.propValues);
	defineLazy(inst._zod, "values", () => def.innerType._zod.values);
	defineLazy(inst._zod, "optin", () => def.innerType?._zod?.optin);
	defineLazy(inst._zod, "optout", () => def.innerType?._zod?.optout);
	inst._zod.parse = (payload, ctx) => {
		if (ctx.direction === "backward") return def.innerType._zod.run(payload, ctx);
		const result = def.innerType._zod.run(payload, ctx);
		if (result instanceof Promise) return result.then(handleReadonlyResult);
		return handleReadonlyResult(result);
	};
});
function handleReadonlyResult(payload) {
	payload.value = Object.freeze(payload.value);
	return payload;
}
const $ZodCustom = /*@__PURE__*/ $constructor("$ZodCustom", (inst, def) => {
	$ZodCheck.init(inst, def);
	$ZodType.init(inst, def);
	inst._zod.parse = (payload, _) => {
		return payload;
	};
	inst._zod.check = (payload) => {
		const input = payload.value;
		const r = def.fn(input);
		if (r instanceof Promise) return r.then((r) => handleRefineResult(r, payload, input, inst));
		handleRefineResult(r, payload, input, inst);
	};
});
function handleRefineResult(result, payload, input, inst) {
	if (!result) {
		const _iss = {
			code: "custom",
			input,
			inst,
			path: [...inst._zod.def.path ?? []],
			continue: !inst._zod.def.abort
		};
		if (inst._zod.def.params) _iss.params = inst._zod.def.params;
		payload.issues.push(issue(_iss));
	}
}
// node_modules/.pnpm/zod@4.4.3/node_modules/zod/v4/core/registries.js
var _a;
var $ZodRegistry = class {
	constructor() {
		this._map = /* @__PURE__ */ new WeakMap();
		this._idmap = /* @__PURE__ */ new Map();
	}
	add(schema, ..._meta) {
		const meta = _meta[0];
		this._map.set(schema, meta);
		if (meta && typeof meta === "object" && "id" in meta) this._idmap.set(meta.id, schema);
		return this;
	}
	clear() {
		this._map = /* @__PURE__ */ new WeakMap();
		this._idmap = /* @__PURE__ */ new Map();
		return this;
	}
	remove(schema) {
		const meta = this._map.get(schema);
		if (meta && typeof meta === "object" && "id" in meta) this._idmap.delete(meta.id);
		this._map.delete(schema);
		return this;
	}
	get(schema) {
		const p = schema._zod.parent;
		if (p) {
			const pm = { ...this.get(p) ?? {} };
			delete pm.id;
			const f = {
				...pm,
				...this._map.get(schema)
			};
			return Object.keys(f).length ? f : void 0;
		}
		return this._map.get(schema);
	}
	has(schema) {
		return this._map.has(schema);
	}
};
function registry() {
	return new $ZodRegistry();
}
(_a = globalThis).__zod_globalRegistry ?? (_a.__zod_globalRegistry = registry());
const globalRegistry = globalThis.__zod_globalRegistry;
// node_modules/.pnpm/zod@4.4.3/node_modules/zod/v4/core/api.js
// @__NO_SIDE_EFFECTS__
function _string(Class, params) {
	return new Class({
		type: "string",
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _email(Class, params) {
	return new Class({
		type: "string",
		format: "email",
		check: "string_format",
		abort: false,
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _guid(Class, params) {
	return new Class({
		type: "string",
		format: "guid",
		check: "string_format",
		abort: false,
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _uuid(Class, params) {
	return new Class({
		type: "string",
		format: "uuid",
		check: "string_format",
		abort: false,
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _uuidv4(Class, params) {
	return new Class({
		type: "string",
		format: "uuid",
		check: "string_format",
		abort: false,
		version: "v4",
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _uuidv6(Class, params) {
	return new Class({
		type: "string",
		format: "uuid",
		check: "string_format",
		abort: false,
		version: "v6",
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _uuidv7(Class, params) {
	return new Class({
		type: "string",
		format: "uuid",
		check: "string_format",
		abort: false,
		version: "v7",
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _url(Class, params) {
	return new Class({
		type: "string",
		format: "url",
		check: "string_format",
		abort: false,
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _emoji(Class, params) {
	return new Class({
		type: "string",
		format: "emoji",
		check: "string_format",
		abort: false,
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _nanoid(Class, params) {
	return new Class({
		type: "string",
		format: "nanoid",
		check: "string_format",
		abort: false,
		...normalizeParams(params)
	});
}
/**
* @deprecated CUID v1 is deprecated by its authors due to information leakage
* (timestamps embedded in the id). Use {@link _cuid2} instead.
* See https://github.com/paralleldrive/cuid.
*/
// @__NO_SIDE_EFFECTS__
function _cuid(Class, params) {
	return new Class({
		type: "string",
		format: "cuid",
		check: "string_format",
		abort: false,
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _cuid2(Class, params) {
	return new Class({
		type: "string",
		format: "cuid2",
		check: "string_format",
		abort: false,
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _ulid(Class, params) {
	return new Class({
		type: "string",
		format: "ulid",
		check: "string_format",
		abort: false,
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _xid(Class, params) {
	return new Class({
		type: "string",
		format: "xid",
		check: "string_format",
		abort: false,
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _ksuid(Class, params) {
	return new Class({
		type: "string",
		format: "ksuid",
		check: "string_format",
		abort: false,
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _ipv4(Class, params) {
	return new Class({
		type: "string",
		format: "ipv4",
		check: "string_format",
		abort: false,
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _ipv6(Class, params) {
	return new Class({
		type: "string",
		format: "ipv6",
		check: "string_format",
		abort: false,
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _cidrv4(Class, params) {
	return new Class({
		type: "string",
		format: "cidrv4",
		check: "string_format",
		abort: false,
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _cidrv6(Class, params) {
	return new Class({
		type: "string",
		format: "cidrv6",
		check: "string_format",
		abort: false,
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _base64(Class, params) {
	return new Class({
		type: "string",
		format: "base64",
		check: "string_format",
		abort: false,
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _base64url(Class, params) {
	return new Class({
		type: "string",
		format: "base64url",
		check: "string_format",
		abort: false,
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _e164(Class, params) {
	return new Class({
		type: "string",
		format: "e164",
		check: "string_format",
		abort: false,
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _jwt(Class, params) {
	return new Class({
		type: "string",
		format: "jwt",
		check: "string_format",
		abort: false,
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _isoDateTime(Class, params) {
	return new Class({
		type: "string",
		format: "datetime",
		check: "string_format",
		offset: false,
		local: false,
		precision: null,
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _isoDate(Class, params) {
	return new Class({
		type: "string",
		format: "date",
		check: "string_format",
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _isoTime(Class, params) {
	return new Class({
		type: "string",
		format: "time",
		check: "string_format",
		precision: null,
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _isoDuration(Class, params) {
	return new Class({
		type: "string",
		format: "duration",
		check: "string_format",
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _number(Class, params) {
	return new Class({
		type: "number",
		checks: [],
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _int(Class, params) {
	return new Class({
		type: "number",
		check: "number_format",
		abort: false,
		format: "safeint",
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _boolean(Class, params) {
	return new Class({
		type: "boolean",
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _unknown(Class) {
	return new Class({ type: "unknown" });
}
// @__NO_SIDE_EFFECTS__
function _never(Class, params) {
	return new Class({
		type: "never",
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _lt(value, params) {
	return new $ZodCheckLessThan({
		check: "less_than",
		...normalizeParams(params),
		value,
		inclusive: false
	});
}
// @__NO_SIDE_EFFECTS__
function _lte(value, params) {
	return new $ZodCheckLessThan({
		check: "less_than",
		...normalizeParams(params),
		value,
		inclusive: true
	});
}
// @__NO_SIDE_EFFECTS__
function _gt(value, params) {
	return new $ZodCheckGreaterThan({
		check: "greater_than",
		...normalizeParams(params),
		value,
		inclusive: false
	});
}
// @__NO_SIDE_EFFECTS__
function _gte(value, params) {
	return new $ZodCheckGreaterThan({
		check: "greater_than",
		...normalizeParams(params),
		value,
		inclusive: true
	});
}
// @__NO_SIDE_EFFECTS__
function _multipleOf(value, params) {
	return new $ZodCheckMultipleOf({
		check: "multiple_of",
		...normalizeParams(params),
		value
	});
}
// @__NO_SIDE_EFFECTS__
function _maxLength(maximum, params) {
	return new $ZodCheckMaxLength({
		check: "max_length",
		...normalizeParams(params),
		maximum
	});
}
// @__NO_SIDE_EFFECTS__
function _minLength(minimum, params) {
	return new $ZodCheckMinLength({
		check: "min_length",
		...normalizeParams(params),
		minimum
	});
}
// @__NO_SIDE_EFFECTS__
function _length(length, params) {
	return new $ZodCheckLengthEquals({
		check: "length_equals",
		...normalizeParams(params),
		length
	});
}
// @__NO_SIDE_EFFECTS__
function _regex(pattern, params) {
	return new $ZodCheckRegex({
		check: "string_format",
		format: "regex",
		...normalizeParams(params),
		pattern
	});
}
// @__NO_SIDE_EFFECTS__
function _lowercase(params) {
	return new $ZodCheckLowerCase({
		check: "string_format",
		format: "lowercase",
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _uppercase(params) {
	return new $ZodCheckUpperCase({
		check: "string_format",
		format: "uppercase",
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _includes(includes, params) {
	return new $ZodCheckIncludes({
		check: "string_format",
		format: "includes",
		...normalizeParams(params),
		includes
	});
}
// @__NO_SIDE_EFFECTS__
function _startsWith(prefix, params) {
	return new $ZodCheckStartsWith({
		check: "string_format",
		format: "starts_with",
		...normalizeParams(params),
		prefix
	});
}
// @__NO_SIDE_EFFECTS__
function _endsWith(suffix, params) {
	return new $ZodCheckEndsWith({
		check: "string_format",
		format: "ends_with",
		...normalizeParams(params),
		suffix
	});
}
// @__NO_SIDE_EFFECTS__
function _overwrite(tx) {
	return new $ZodCheckOverwrite({
		check: "overwrite",
		tx
	});
}
// @__NO_SIDE_EFFECTS__
function _normalize(form) {
	return /* @__PURE__ */ _overwrite((input) => input.normalize(form));
}
// @__NO_SIDE_EFFECTS__
function _trim() {
	return /* @__PURE__ */ _overwrite((input) => input.trim());
}
// @__NO_SIDE_EFFECTS__
function _toLowerCase() {
	return /* @__PURE__ */ _overwrite((input) => input.toLowerCase());
}
// @__NO_SIDE_EFFECTS__
function _toUpperCase() {
	return /* @__PURE__ */ _overwrite((input) => input.toUpperCase());
}
// @__NO_SIDE_EFFECTS__
function _slugify() {
	return /* @__PURE__ */ _overwrite((input) => slugify(input));
}
// @__NO_SIDE_EFFECTS__
function _array(Class, element, params) {
	return new Class({
		type: "array",
		element,
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _refine(Class, fn, _params) {
	return new Class({
		type: "custom",
		check: "custom",
		fn,
		...normalizeParams(_params)
	});
}
// @__NO_SIDE_EFFECTS__
function _superRefine(fn, params) {
	const ch = /* @__PURE__ */ _check((payload) => {
		payload.addIssue = (issue$2) => {
			if (typeof issue$2 === "string") payload.issues.push(issue(issue$2, payload.value, ch._zod.def));
			else {
				const _issue = issue$2;
				if (_issue.fatal) _issue.continue = false;
				_issue.code ?? (_issue.code = "custom");
				_issue.input ?? (_issue.input = payload.value);
				_issue.inst ?? (_issue.inst = ch);
				_issue.continue ?? (_issue.continue = !ch._zod.def.abort);
				payload.issues.push(issue(_issue));
			}
		};
		return fn(payload.value, payload);
	}, params);
	return ch;
}
// @__NO_SIDE_EFFECTS__
function _check(fn, params) {
	const ch = new $ZodCheck({
		check: "custom",
		...normalizeParams(params)
	});
	ch._zod.check = fn;
	return ch;
}
// node_modules/.pnpm/zod@4.4.3/node_modules/zod/v4/core/to-json-schema.js
function initializeContext(params) {
	let target = params?.target ?? "draft-2020-12";
	if (target === "draft-4") target = "draft-04";
	if (target === "draft-7") target = "draft-07";
	return {
		processors: params.processors ?? {},
		metadataRegistry: params?.metadata ?? globalRegistry,
		target,
		unrepresentable: params?.unrepresentable ?? "throw",
		override: params?.override ?? (() => {}),
		io: params?.io ?? "output",
		counter: 0,
		seen: /* @__PURE__ */ new Map(),
		cycles: params?.cycles ?? "ref",
		reused: params?.reused ?? "inline",
		external: params?.external ?? void 0
	};
}
function process$1(schema, ctx, _params = {
	path: [],
	schemaPath: []
}) {
	var _a;
	const def = schema._zod.def;
	const seen = ctx.seen.get(schema);
	if (seen) {
		seen.count++;
		if (_params.schemaPath.includes(schema)) seen.cycle = _params.path;
		return seen.schema;
	}
	const result = {
		schema: {},
		count: 1,
		cycle: void 0,
		path: _params.path
	};
	ctx.seen.set(schema, result);
	const overrideSchema = schema._zod.toJSONSchema?.();
	if (overrideSchema) result.schema = overrideSchema;
	else {
		const params = {
			..._params,
			schemaPath: [..._params.schemaPath, schema],
			path: _params.path
		};
		if (schema._zod.processJSONSchema) schema._zod.processJSONSchema(ctx, result.schema, params);
		else {
			const _json = result.schema;
			const processor = ctx.processors[def.type];
			if (!processor) throw new Error(`[toJSONSchema]: Non-representable type encountered: ${def.type}`);
			processor(schema, ctx, _json, params);
		}
		const parent = schema._zod.parent;
		if (parent) {
			if (!result.ref) result.ref = parent;
			process$1(parent, ctx, params);
			ctx.seen.get(parent).isParent = true;
		}
	}
	const meta = ctx.metadataRegistry.get(schema);
	if (meta) Object.assign(result.schema, meta);
	if (ctx.io === "input" && isTransforming(schema)) {
		delete result.schema.examples;
		delete result.schema.default;
	}
	if (ctx.io === "input" && "_prefault" in result.schema) (_a = result.schema).default ?? (_a.default = result.schema._prefault);
	delete result.schema._prefault;
	return ctx.seen.get(schema).schema;
}
function extractDefs(ctx, schema) {
	const root = ctx.seen.get(schema);
	if (!root) throw new Error("Unprocessed schema. This is a bug in Zod.");
	const idToSchema = /* @__PURE__ */ new Map();
	for (const entry of ctx.seen.entries()) {
		const id = ctx.metadataRegistry.get(entry[0])?.id;
		if (id) {
			const existing = idToSchema.get(id);
			if (existing && existing !== entry[0]) throw new Error(`Duplicate schema id "${id}" detected during JSON Schema conversion. Two different schemas cannot share the same id when converted together.`);
			idToSchema.set(id, entry[0]);
		}
	}
	const makeURI = (entry) => {
		const defsSegment = ctx.target === "draft-2020-12" ? "$defs" : "definitions";
		if (ctx.external) {
			const externalId = ctx.external.registry.get(entry[0])?.id;
			const uriGenerator = ctx.external.uri ?? ((id) => id);
			if (externalId) return { ref: uriGenerator(externalId) };
			const id = entry[1].defId ?? entry[1].schema.id ?? `schema${ctx.counter++}`;
			entry[1].defId = id;
			return {
				defId: id,
				ref: `${uriGenerator("__shared")}#/${defsSegment}/${id}`
			};
		}
		if (entry[1] === root) return { ref: "#" };
		const defUriPrefix = `#/${defsSegment}/`;
		const defId = entry[1].schema.id ?? `__schema${ctx.counter++}`;
		return {
			defId,
			ref: defUriPrefix + defId
		};
	};
	const extractToDef = (entry) => {
		if (entry[1].schema.$ref) return;
		const seen = entry[1];
		const { ref, defId } = makeURI(entry);
		seen.def = { ...seen.schema };
		if (defId) seen.defId = defId;
		const schema = seen.schema;
		for (const key in schema) delete schema[key];
		schema.$ref = ref;
	};
	if (ctx.cycles === "throw") for (const entry of ctx.seen.entries()) {
		const seen = entry[1];
		if (seen.cycle) throw new Error(`Cycle detected: #/${seen.cycle?.join("/")}/<root>

Set the \`cycles\` parameter to \`"ref"\` to resolve cyclical schemas with defs.`);
	}
	for (const entry of ctx.seen.entries()) {
		const seen = entry[1];
		if (schema === entry[0]) {
			extractToDef(entry);
			continue;
		}
		if (ctx.external) {
			const ext = ctx.external.registry.get(entry[0])?.id;
			if (schema !== entry[0] && ext) {
				extractToDef(entry);
				continue;
			}
		}
		if (ctx.metadataRegistry.get(entry[0])?.id) {
			extractToDef(entry);
			continue;
		}
		if (seen.cycle) {
			extractToDef(entry);
			continue;
		}
		if (seen.count > 1) {
			if (ctx.reused === "ref") {
				extractToDef(entry);
				continue;
			}
		}
	}
}
function finalize(ctx, schema) {
	const root = ctx.seen.get(schema);
	if (!root) throw new Error("Unprocessed schema. This is a bug in Zod.");
	const flattenRef = (zodSchema) => {
		const seen = ctx.seen.get(zodSchema);
		if (seen.ref === null) return;
		const schema = seen.def ?? seen.schema;
		const _cached = { ...schema };
		const ref = seen.ref;
		seen.ref = null;
		if (ref) {
			flattenRef(ref);
			const refSeen = ctx.seen.get(ref);
			const refSchema = refSeen.schema;
			if (refSchema.$ref && (ctx.target === "draft-07" || ctx.target === "draft-04" || ctx.target === "openapi-3.0")) {
				schema.allOf = schema.allOf ?? [];
				schema.allOf.push(refSchema);
			} else Object.assign(schema, refSchema);
			Object.assign(schema, _cached);
			if (zodSchema._zod.parent === ref) for (const key in schema) {
				if (key === "$ref" || key === "allOf") continue;
				if (!(key in _cached)) delete schema[key];
			}
			if (refSchema.$ref && refSeen.def) for (const key in schema) {
				if (key === "$ref" || key === "allOf") continue;
				if (key in refSeen.def && JSON.stringify(schema[key]) === JSON.stringify(refSeen.def[key])) delete schema[key];
			}
		}
		const parent = zodSchema._zod.parent;
		if (parent && parent !== ref) {
			flattenRef(parent);
			const parentSeen = ctx.seen.get(parent);
			if (parentSeen?.schema.$ref) {
				schema.$ref = parentSeen.schema.$ref;
				if (parentSeen.def) for (const key in schema) {
					if (key === "$ref" || key === "allOf") continue;
					if (key in parentSeen.def && JSON.stringify(schema[key]) === JSON.stringify(parentSeen.def[key])) delete schema[key];
				}
			}
		}
		ctx.override({
			zodSchema,
			jsonSchema: schema,
			path: seen.path ?? []
		});
	};
	for (const entry of [...ctx.seen.entries()].reverse()) flattenRef(entry[0]);
	const result = {};
	if (ctx.target === "draft-2020-12") result.$schema = "https://json-schema.org/draft/2020-12/schema";
	else if (ctx.target === "draft-07") result.$schema = "http://json-schema.org/draft-07/schema#";
	else if (ctx.target === "draft-04") result.$schema = "http://json-schema.org/draft-04/schema#";
	else if (ctx.target === "openapi-3.0") {}
	if (ctx.external?.uri) {
		const id = ctx.external.registry.get(schema)?.id;
		if (!id) throw new Error("Schema is missing an `id` property");
		result.$id = ctx.external.uri(id);
	}
	Object.assign(result, root.def ?? root.schema);
	const rootMetaId = ctx.metadataRegistry.get(schema)?.id;
	if (rootMetaId !== void 0 && result.id === rootMetaId) delete result.id;
	const defs = ctx.external?.defs ?? {};
	for (const entry of ctx.seen.entries()) {
		const seen = entry[1];
		if (seen.def && seen.defId) {
			if (seen.def.id === seen.defId) delete seen.def.id;
			defs[seen.defId] = seen.def;
		}
	}
	if (ctx.external) {} else if (Object.keys(defs).length > 0) {
		if (ctx.target === "draft-2020-12") result.$defs = defs;
		else result.definitions = defs;
	}
	try {
		const finalized = JSON.parse(JSON.stringify(result));
		Object.defineProperty(finalized, "~standard", {
			value: {
				...schema["~standard"],
				jsonSchema: {
					input: createStandardJSONSchemaMethod(schema, "input", ctx.processors),
					output: createStandardJSONSchemaMethod(schema, "output", ctx.processors)
				}
			},
			enumerable: false,
			writable: false
		});
		return finalized;
	} catch (_err) {
		throw new Error("Error converting schema to JSON.");
	}
}
function isTransforming(_schema, _ctx) {
	const ctx = _ctx ?? { seen: /* @__PURE__ */ new Set() };
	if (ctx.seen.has(_schema)) return false;
	ctx.seen.add(_schema);
	const def = _schema._zod.def;
	if (def.type === "transform") return true;
	if (def.type === "array") return isTransforming(def.element, ctx);
	if (def.type === "set") return isTransforming(def.valueType, ctx);
	if (def.type === "lazy") return isTransforming(def.getter(), ctx);
	if (def.type === "promise" || def.type === "optional" || def.type === "nonoptional" || def.type === "nullable" || def.type === "readonly" || def.type === "default" || def.type === "prefault") return isTransforming(def.innerType, ctx);
	if (def.type === "intersection") return isTransforming(def.left, ctx) || isTransforming(def.right, ctx);
	if (def.type === "record" || def.type === "map") return isTransforming(def.keyType, ctx) || isTransforming(def.valueType, ctx);
	if (def.type === "pipe") {
		if (_schema._zod.traits.has("$ZodCodec")) return true;
		return isTransforming(def.in, ctx) || isTransforming(def.out, ctx);
	}
	if (def.type === "object") {
		for (const key in def.shape) if (isTransforming(def.shape[key], ctx)) return true;
		return false;
	}
	if (def.type === "union") {
		for (const option of def.options) if (isTransforming(option, ctx)) return true;
		return false;
	}
	if (def.type === "tuple") {
		for (const item of def.items) if (isTransforming(item, ctx)) return true;
		if (def.rest && isTransforming(def.rest, ctx)) return true;
		return false;
	}
	return false;
}
/**
* Creates a toJSONSchema method for a schema instance.
* This encapsulates the logic of initializing context, processing, extracting defs, and finalizing.
*/
const createToJSONSchemaMethod = (schema, processors = {}) => (params) => {
	const ctx = initializeContext({
		...params,
		processors
	});
	process$1(schema, ctx);
	extractDefs(ctx, schema);
	return finalize(ctx, schema);
};
const createStandardJSONSchemaMethod = (schema, io, processors = {}) => (params) => {
	const { libraryOptions, target } = params ?? {};
	const ctx = initializeContext({
		...libraryOptions ?? {},
		target,
		io,
		processors
	});
	process$1(schema, ctx);
	extractDefs(ctx, schema);
	return finalize(ctx, schema);
};
// node_modules/.pnpm/zod@4.4.3/node_modules/zod/v4/core/json-schema-processors.js
const formatMap = {
	guid: "uuid",
	url: "uri",
	datetime: "date-time",
	json_string: "json-string",
	regex: ""
};
const stringProcessor = (schema, ctx, _json, _params) => {
	const json = _json;
	json.type = "string";
	const { minimum, maximum, format, patterns, contentEncoding } = schema._zod.bag;
	if (typeof minimum === "number") json.minLength = minimum;
	if (typeof maximum === "number") json.maxLength = maximum;
	if (format) {
		json.format = formatMap[format] ?? format;
		if (json.format === "") delete json.format;
		if (format === "time") delete json.format;
	}
	if (contentEncoding) json.contentEncoding = contentEncoding;
	if (patterns && patterns.size > 0) {
		const regexes = [...patterns];
		if (regexes.length === 1) json.pattern = regexes[0].source;
		else if (regexes.length > 1) json.allOf = [...regexes.map((regex) => ({
			...ctx.target === "draft-07" || ctx.target === "draft-04" || ctx.target === "openapi-3.0" ? { type: "string" } : {},
			pattern: regex.source
		}))];
	}
};
const numberProcessor = (schema, ctx, _json, _params) => {
	const json = _json;
	const { minimum, maximum, format, multipleOf, exclusiveMaximum, exclusiveMinimum } = schema._zod.bag;
	if (typeof format === "string" && format.includes("int")) json.type = "integer";
	else json.type = "number";
	const exMin = typeof exclusiveMinimum === "number" && exclusiveMinimum >= (minimum ?? Number.NEGATIVE_INFINITY);
	const exMax = typeof exclusiveMaximum === "number" && exclusiveMaximum <= (maximum ?? Number.POSITIVE_INFINITY);
	const legacy = ctx.target === "draft-04" || ctx.target === "openapi-3.0";
	if (exMin) {
		if (legacy) {
			json.minimum = exclusiveMinimum;
			json.exclusiveMinimum = true;
		} else json.exclusiveMinimum = exclusiveMinimum;
	} else if (typeof minimum === "number") json.minimum = minimum;
	if (exMax) {
		if (legacy) {
			json.maximum = exclusiveMaximum;
			json.exclusiveMaximum = true;
		} else json.exclusiveMaximum = exclusiveMaximum;
	} else if (typeof maximum === "number") json.maximum = maximum;
	if (typeof multipleOf === "number") json.multipleOf = multipleOf;
};
const booleanProcessor = (_schema, _ctx, json, _params) => {
	json.type = "boolean";
};
const bigintProcessor = (_schema, ctx, _json, _params) => {
	if (ctx.unrepresentable === "throw") throw new Error("BigInt cannot be represented in JSON Schema");
};
const symbolProcessor = (_schema, ctx, _json, _params) => {
	if (ctx.unrepresentable === "throw") throw new Error("Symbols cannot be represented in JSON Schema");
};
const nullProcessor = (_schema, ctx, json, _params) => {
	if (ctx.target === "openapi-3.0") {
		json.type = "string";
		json.nullable = true;
		json.enum = [null];
	} else json.type = "null";
};
const undefinedProcessor = (_schema, ctx, _json, _params) => {
	if (ctx.unrepresentable === "throw") throw new Error("Undefined cannot be represented in JSON Schema");
};
const voidProcessor = (_schema, ctx, _json, _params) => {
	if (ctx.unrepresentable === "throw") throw new Error("Void cannot be represented in JSON Schema");
};
const neverProcessor = (_schema, _ctx, json, _params) => {
	json.not = {};
};
const anyProcessor = (_schema, _ctx, _json, _params) => {};
const unknownProcessor = (_schema, _ctx, _json, _params) => {};
const dateProcessor = (_schema, ctx, _json, _params) => {
	if (ctx.unrepresentable === "throw") throw new Error("Date cannot be represented in JSON Schema");
};
const enumProcessor = (schema, _ctx, json, _params) => {
	const def = schema._zod.def;
	const values = getEnumValues(def.entries);
	if (values.every((v) => typeof v === "number")) json.type = "number";
	if (values.every((v) => typeof v === "string")) json.type = "string";
	json.enum = values;
};
const literalProcessor = (schema, ctx, json, _params) => {
	const def = schema._zod.def;
	const vals = [];
	for (const val of def.values) if (val === void 0) {
		if (ctx.unrepresentable === "throw") throw new Error("Literal `undefined` cannot be represented in JSON Schema");
	} else if (typeof val === "bigint") {
		if (ctx.unrepresentable === "throw") throw new Error("BigInt literals cannot be represented in JSON Schema");
		else vals.push(Number(val));
	} else vals.push(val);
	if (vals.length === 0) {} else if (vals.length === 1) {
		const val = vals[0];
		json.type = val === null ? "null" : typeof val;
		if (ctx.target === "draft-04" || ctx.target === "openapi-3.0") json.enum = [val];
		else json.const = val;
	} else {
		if (vals.every((v) => typeof v === "number")) json.type = "number";
		if (vals.every((v) => typeof v === "string")) json.type = "string";
		if (vals.every((v) => typeof v === "boolean")) json.type = "boolean";
		if (vals.every((v) => v === null)) json.type = "null";
		json.enum = vals;
	}
};
const nanProcessor = (_schema, ctx, _json, _params) => {
	if (ctx.unrepresentable === "throw") throw new Error("NaN cannot be represented in JSON Schema");
};
const templateLiteralProcessor = (schema, _ctx, json, _params) => {
	const _json = json;
	const pattern = schema._zod.pattern;
	if (!pattern) throw new Error("Pattern not found in template literal");
	_json.type = "string";
	_json.pattern = pattern.source;
};
const fileProcessor = (schema, _ctx, json, _params) => {
	const _json = json;
	const file = {
		type: "string",
		format: "binary",
		contentEncoding: "binary"
	};
	const { minimum, maximum, mime } = schema._zod.bag;
	if (minimum !== void 0) file.minLength = minimum;
	if (maximum !== void 0) file.maxLength = maximum;
	if (mime) {
		if (mime.length === 1) {
			file.contentMediaType = mime[0];
			Object.assign(_json, file);
		} else {
			Object.assign(_json, file);
			_json.anyOf = mime.map((m) => ({ contentMediaType: m }));
		}
	} else Object.assign(_json, file);
};
const successProcessor = (_schema, _ctx, json, _params) => {
	json.type = "boolean";
};
const customProcessor = (_schema, ctx, _json, _params) => {
	if (ctx.unrepresentable === "throw") throw new Error("Custom types cannot be represented in JSON Schema");
};
const functionProcessor = (_schema, ctx, _json, _params) => {
	if (ctx.unrepresentable === "throw") throw new Error("Function types cannot be represented in JSON Schema");
};
const transformProcessor = (_schema, ctx, _json, _params) => {
	if (ctx.unrepresentable === "throw") throw new Error("Transforms cannot be represented in JSON Schema");
};
const mapProcessor = (_schema, ctx, _json, _params) => {
	if (ctx.unrepresentable === "throw") throw new Error("Map cannot be represented in JSON Schema");
};
const setProcessor = (_schema, ctx, _json, _params) => {
	if (ctx.unrepresentable === "throw") throw new Error("Set cannot be represented in JSON Schema");
};
const arrayProcessor = (schema, ctx, _json, params) => {
	const json = _json;
	const def = schema._zod.def;
	const { minimum, maximum } = schema._zod.bag;
	if (typeof minimum === "number") json.minItems = minimum;
	if (typeof maximum === "number") json.maxItems = maximum;
	json.type = "array";
	json.items = process$1(def.element, ctx, {
		...params,
		path: [...params.path, "items"]
	});
};
const objectProcessor = (schema, ctx, _json, params) => {
	const json = _json;
	const def = schema._zod.def;
	json.type = "object";
	json.properties = {};
	const shape = def.shape;
	for (const key in shape) json.properties[key] = process$1(shape[key], ctx, {
		...params,
		path: [
			...params.path,
			"properties",
			key
		]
	});
	const allKeys = new Set(Object.keys(shape));
	const requiredKeys = new Set([...allKeys].filter((key) => {
		const v = def.shape[key]._zod;
		if (ctx.io === "input") return v.optin === void 0;
		else return v.optout === void 0;
	}));
	if (requiredKeys.size > 0) json.required = Array.from(requiredKeys);
	if (def.catchall?._zod.def.type === "never") json.additionalProperties = false;
	else if (!def.catchall) {
		if (ctx.io === "output") json.additionalProperties = false;
	} else if (def.catchall) json.additionalProperties = process$1(def.catchall, ctx, {
		...params,
		path: [...params.path, "additionalProperties"]
	});
};
const unionProcessor = (schema, ctx, json, params) => {
	const def = schema._zod.def;
	const isExclusive = def.inclusive === false;
	const options = def.options.map((x, i) => process$1(x, ctx, {
		...params,
		path: [
			...params.path,
			isExclusive ? "oneOf" : "anyOf",
			i
		]
	}));
	if (isExclusive) json.oneOf = options;
	else json.anyOf = options;
};
const intersectionProcessor = (schema, ctx, json, params) => {
	const def = schema._zod.def;
	const a = process$1(def.left, ctx, {
		...params,
		path: [
			...params.path,
			"allOf",
			0
		]
	});
	const b = process$1(def.right, ctx, {
		...params,
		path: [
			...params.path,
			"allOf",
			1
		]
	});
	const isSimpleIntersection = (val) => "allOf" in val && Object.keys(val).length === 1;
	json.allOf = [...isSimpleIntersection(a) ? a.allOf : [a], ...isSimpleIntersection(b) ? b.allOf : [b]];
};
const tupleProcessor = (schema, ctx, _json, params) => {
	const json = _json;
	const def = schema._zod.def;
	json.type = "array";
	const prefixPath = ctx.target === "draft-2020-12" ? "prefixItems" : "items";
	const restPath = ctx.target === "draft-2020-12" ? "items" : ctx.target === "openapi-3.0" ? "items" : "additionalItems";
	const prefixItems = def.items.map((x, i) => process$1(x, ctx, {
		...params,
		path: [
			...params.path,
			prefixPath,
			i
		]
	}));
	const rest = def.rest ? process$1(def.rest, ctx, {
		...params,
		path: [
			...params.path,
			restPath,
			...ctx.target === "openapi-3.0" ? [def.items.length] : []
		]
	}) : null;
	if (ctx.target === "draft-2020-12") {
		json.prefixItems = prefixItems;
		if (rest) json.items = rest;
	} else if (ctx.target === "openapi-3.0") {
		json.items = { anyOf: prefixItems };
		if (rest) json.items.anyOf.push(rest);
		json.minItems = prefixItems.length;
		if (!rest) json.maxItems = prefixItems.length;
	} else {
		json.items = prefixItems;
		if (rest) json.additionalItems = rest;
	}
	const { minimum, maximum } = schema._zod.bag;
	if (typeof minimum === "number") json.minItems = minimum;
	if (typeof maximum === "number") json.maxItems = maximum;
};
const recordProcessor = (schema, ctx, _json, params) => {
	const json = _json;
	const def = schema._zod.def;
	json.type = "object";
	const keyType = def.keyType;
	const patterns = keyType._zod.bag?.patterns;
	if (def.mode === "loose" && patterns && patterns.size > 0) {
		const valueSchema = process$1(def.valueType, ctx, {
			...params,
			path: [
				...params.path,
				"patternProperties",
				"*"
			]
		});
		json.patternProperties = {};
		for (const pattern of patterns) json.patternProperties[pattern.source] = valueSchema;
	} else {
		if (ctx.target === "draft-07" || ctx.target === "draft-2020-12") json.propertyNames = process$1(def.keyType, ctx, {
			...params,
			path: [...params.path, "propertyNames"]
		});
		json.additionalProperties = process$1(def.valueType, ctx, {
			...params,
			path: [...params.path, "additionalProperties"]
		});
	}
	const keyValues = keyType._zod.values;
	if (keyValues) {
		const validKeyValues = [...keyValues].filter((v) => typeof v === "string" || typeof v === "number");
		if (validKeyValues.length > 0) json.required = validKeyValues;
	}
};
const nullableProcessor = (schema, ctx, json, params) => {
	const def = schema._zod.def;
	const inner = process$1(def.innerType, ctx, params);
	const seen = ctx.seen.get(schema);
	if (ctx.target === "openapi-3.0") {
		seen.ref = def.innerType;
		json.nullable = true;
	} else json.anyOf = [inner, { type: "null" }];
};
const nonoptionalProcessor = (schema, ctx, _json, params) => {
	const def = schema._zod.def;
	process$1(def.innerType, ctx, params);
	const seen = ctx.seen.get(schema);
	seen.ref = def.innerType;
};
const defaultProcessor = (schema, ctx, json, params) => {
	const def = schema._zod.def;
	process$1(def.innerType, ctx, params);
	const seen = ctx.seen.get(schema);
	seen.ref = def.innerType;
	json.default = JSON.parse(JSON.stringify(def.defaultValue));
};
const prefaultProcessor = (schema, ctx, json, params) => {
	const def = schema._zod.def;
	process$1(def.innerType, ctx, params);
	const seen = ctx.seen.get(schema);
	seen.ref = def.innerType;
	if (ctx.io === "input") json._prefault = JSON.parse(JSON.stringify(def.defaultValue));
};
const catchProcessor = (schema, ctx, json, params) => {
	const def = schema._zod.def;
	process$1(def.innerType, ctx, params);
	const seen = ctx.seen.get(schema);
	seen.ref = def.innerType;
	let catchValue;
	try {
		catchValue = def.catchValue(void 0);
	} catch {
		throw new Error("Dynamic catch values are not supported in JSON Schema");
	}
	json.default = catchValue;
};
const pipeProcessor = (schema, ctx, _json, params) => {
	const def = schema._zod.def;
	const inIsTransform = def.in._zod.traits.has("$ZodTransform");
	const innerType = ctx.io === "input" ? inIsTransform ? def.out : def.in : def.out;
	process$1(innerType, ctx, params);
	const seen = ctx.seen.get(schema);
	seen.ref = innerType;
};
const readonlyProcessor = (schema, ctx, json, params) => {
	const def = schema._zod.def;
	process$1(def.innerType, ctx, params);
	const seen = ctx.seen.get(schema);
	seen.ref = def.innerType;
	json.readOnly = true;
};
const promiseProcessor = (schema, ctx, _json, params) => {
	const def = schema._zod.def;
	process$1(def.innerType, ctx, params);
	const seen = ctx.seen.get(schema);
	seen.ref = def.innerType;
};
const optionalProcessor = (schema, ctx, _json, params) => {
	const def = schema._zod.def;
	process$1(def.innerType, ctx, params);
	const seen = ctx.seen.get(schema);
	seen.ref = def.innerType;
};
const lazyProcessor = (schema, ctx, _json, params) => {
	const innerType = schema._zod.innerType;
	process$1(innerType, ctx, params);
	const seen = ctx.seen.get(schema);
	seen.ref = innerType;
};
const allProcessors = {
	string: stringProcessor,
	number: numberProcessor,
	boolean: booleanProcessor,
	bigint: bigintProcessor,
	symbol: symbolProcessor,
	null: nullProcessor,
	undefined: undefinedProcessor,
	void: voidProcessor,
	never: neverProcessor,
	any: anyProcessor,
	unknown: unknownProcessor,
	date: dateProcessor,
	enum: enumProcessor,
	literal: literalProcessor,
	nan: nanProcessor,
	template_literal: templateLiteralProcessor,
	file: fileProcessor,
	success: successProcessor,
	custom: customProcessor,
	function: functionProcessor,
	transform: transformProcessor,
	map: mapProcessor,
	set: setProcessor,
	array: arrayProcessor,
	object: objectProcessor,
	union: unionProcessor,
	intersection: intersectionProcessor,
	tuple: tupleProcessor,
	record: recordProcessor,
	nullable: nullableProcessor,
	nonoptional: nonoptionalProcessor,
	default: defaultProcessor,
	prefault: prefaultProcessor,
	catch: catchProcessor,
	pipe: pipeProcessor,
	readonly: readonlyProcessor,
	promise: promiseProcessor,
	optional: optionalProcessor,
	lazy: lazyProcessor
};
function toJSONSchema(input, params) {
	if ("_idmap" in input) {
		const registry = input;
		const ctx = initializeContext({
			...params,
			processors: allProcessors
		});
		const defs = {};
		for (const entry of registry._idmap.entries()) {
			const [_, schema] = entry;
			process$1(schema, ctx);
		}
		const schemas = {};
		ctx.external = {
			registry,
			uri: params?.uri,
			defs
		};
		for (const entry of registry._idmap.entries()) {
			const [key, schema] = entry;
			extractDefs(ctx, schema);
			schemas[key] = finalize(ctx, schema);
		}
		if (Object.keys(defs).length > 0) schemas.__shared = { [ctx.target === "draft-2020-12" ? "$defs" : "definitions"]: defs };
		return { schemas };
	}
	const ctx = initializeContext({
		...params,
		processors: allProcessors
	});
	process$1(input, ctx);
	extractDefs(ctx, input);
	return finalize(ctx, input);
}
// node_modules/.pnpm/zod@4.4.3/node_modules/zod/v4/classic/iso.js
const ZodISODateTime = /*@__PURE__*/ $constructor("ZodISODateTime", (inst, def) => {
	$ZodISODateTime.init(inst, def);
	ZodStringFormat.init(inst, def);
});
function datetime(params) {
	return /* @__PURE__ */ _isoDateTime(ZodISODateTime, params);
}
const ZodISODate = /*@__PURE__*/ $constructor("ZodISODate", (inst, def) => {
	$ZodISODate.init(inst, def);
	ZodStringFormat.init(inst, def);
});
function date(params) {
	return /* @__PURE__ */ _isoDate(ZodISODate, params);
}
const ZodISOTime = /*@__PURE__*/ $constructor("ZodISOTime", (inst, def) => {
	$ZodISOTime.init(inst, def);
	ZodStringFormat.init(inst, def);
});
function time(params) {
	return /* @__PURE__ */ _isoTime(ZodISOTime, params);
}
const ZodISODuration = /*@__PURE__*/ $constructor("ZodISODuration", (inst, def) => {
	$ZodISODuration.init(inst, def);
	ZodStringFormat.init(inst, def);
});
function duration(params) {
	return /* @__PURE__ */ _isoDuration(ZodISODuration, params);
}
// node_modules/.pnpm/zod@4.4.3/node_modules/zod/v4/classic/errors.js
const initializer = (inst, issues) => {
	$ZodError.init(inst, issues);
	inst.name = "ZodError";
	Object.defineProperties(inst, {
		format: { value: (mapper) => formatError(inst, mapper) },
		flatten: { value: (mapper) => flattenError(inst, mapper) },
		addIssue: { value: (issue) => {
			inst.issues.push(issue);
			inst.message = JSON.stringify(inst.issues, jsonStringifyReplacer, 2);
		} },
		addIssues: { value: (issues) => {
			inst.issues.push(...issues);
			inst.message = JSON.stringify(inst.issues, jsonStringifyReplacer, 2);
		} },
		isEmpty: { get() {
			return inst.issues.length === 0;
		} }
	});
};
const ZodRealError = /*@__PURE__*/ $constructor("ZodError", initializer, { Parent: Error });
// node_modules/.pnpm/zod@4.4.3/node_modules/zod/v4/classic/parse.js
const parse = /* @__PURE__ */ _parse(ZodRealError);
const parseAsync = /* @__PURE__ */ _parseAsync(ZodRealError);
const safeParse = /* @__PURE__ */ _safeParse(ZodRealError);
const safeParseAsync = /* @__PURE__ */ _safeParseAsync(ZodRealError);
const encode = /* @__PURE__ */ _encode(ZodRealError);
const decode = /* @__PURE__ */ _decode(ZodRealError);
const encodeAsync = /* @__PURE__ */ _encodeAsync(ZodRealError);
const decodeAsync = /* @__PURE__ */ _decodeAsync(ZodRealError);
const safeEncode = /* @__PURE__ */ _safeEncode(ZodRealError);
const safeDecode = /* @__PURE__ */ _safeDecode(ZodRealError);
const safeEncodeAsync = /* @__PURE__ */ _safeEncodeAsync(ZodRealError);
const safeDecodeAsync = /* @__PURE__ */ _safeDecodeAsync(ZodRealError);
// node_modules/.pnpm/zod@4.4.3/node_modules/zod/v4/classic/schemas.js
const _installedGroups = /* @__PURE__ */ new WeakMap();
function _installLazyMethods(inst, group, methods) {
	const proto = Object.getPrototypeOf(inst);
	let installed = _installedGroups.get(proto);
	if (!installed) {
		installed = /* @__PURE__ */ new Set();
		_installedGroups.set(proto, installed);
	}
	if (installed.has(group)) return;
	installed.add(group);
	for (const key in methods) {
		const fn = methods[key];
		Object.defineProperty(proto, key, {
			configurable: true,
			enumerable: false,
			get() {
				const bound = fn.bind(this);
				Object.defineProperty(this, key, {
					configurable: true,
					writable: true,
					enumerable: true,
					value: bound
				});
				return bound;
			},
			set(v) {
				Object.defineProperty(this, key, {
					configurable: true,
					writable: true,
					enumerable: true,
					value: v
				});
			}
		});
	}
}
const ZodType = /*@__PURE__*/ $constructor("ZodType", (inst, def) => {
	$ZodType.init(inst, def);
	Object.assign(inst["~standard"], { jsonSchema: {
		input: createStandardJSONSchemaMethod(inst, "input"),
		output: createStandardJSONSchemaMethod(inst, "output")
	} });
	inst.toJSONSchema = createToJSONSchemaMethod(inst, {});
	inst.def = def;
	inst.type = def.type;
	Object.defineProperty(inst, "_def", { value: def });
	inst.parse = (data, params) => parse(inst, data, params, { callee: inst.parse });
	inst.safeParse = (data, params) => safeParse(inst, data, params);
	inst.parseAsync = async (data, params) => parseAsync(inst, data, params, { callee: inst.parseAsync });
	inst.safeParseAsync = async (data, params) => safeParseAsync(inst, data, params);
	inst.spa = inst.safeParseAsync;
	inst.encode = (data, params) => encode(inst, data, params);
	inst.decode = (data, params) => decode(inst, data, params);
	inst.encodeAsync = async (data, params) => encodeAsync(inst, data, params);
	inst.decodeAsync = async (data, params) => decodeAsync(inst, data, params);
	inst.safeEncode = (data, params) => safeEncode(inst, data, params);
	inst.safeDecode = (data, params) => safeDecode(inst, data, params);
	inst.safeEncodeAsync = async (data, params) => safeEncodeAsync(inst, data, params);
	inst.safeDecodeAsync = async (data, params) => safeDecodeAsync(inst, data, params);
	_installLazyMethods(inst, "ZodType", {
		check(...chks) {
			const def = this.def;
			return this.clone(mergeDefs(def, { checks: [...def.checks ?? [], ...chks.map((ch) => typeof ch === "function" ? { _zod: {
				check: ch,
				def: { check: "custom" },
				onattach: []
			} } : ch)] }), { parent: true });
		},
		with(...chks) {
			return this.check(...chks);
		},
		clone(def, params) {
			return clone(this, def, params);
		},
		brand() {
			return this;
		},
		register(reg, meta) {
			reg.add(this, meta);
			return this;
		},
		refine(check, params) {
			return this.check(refine(check, params));
		},
		superRefine(refinement, params) {
			return this.check(superRefine(refinement, params));
		},
		overwrite(fn) {
			return this.check(/* @__PURE__ */ _overwrite(fn));
		},
		optional() {
			return optional(this);
		},
		exactOptional() {
			return exactOptional(this);
		},
		nullable() {
			return nullable(this);
		},
		nullish() {
			return optional(nullable(this));
		},
		nonoptional(params) {
			return nonoptional(this, params);
		},
		array() {
			return array(this);
		},
		or(arg) {
			return union([this, arg]);
		},
		and(arg) {
			return intersection(this, arg);
		},
		transform(tx) {
			return pipe(this, transform(tx));
		},
		default(d) {
			return _default(this, d);
		},
		prefault(d) {
			return prefault(this, d);
		},
		catch(params) {
			return _catch(this, params);
		},
		pipe(target) {
			return pipe(this, target);
		},
		readonly() {
			return readonly(this);
		},
		describe(description) {
			const cl = this.clone();
			globalRegistry.add(cl, { description });
			return cl;
		},
		meta(...args) {
			if (args.length === 0) return globalRegistry.get(this);
			const cl = this.clone();
			globalRegistry.add(cl, args[0]);
			return cl;
		},
		isOptional() {
			return this.safeParse(void 0).success;
		},
		isNullable() {
			return this.safeParse(null).success;
		},
		apply(fn) {
			return fn(this);
		}
	});
	Object.defineProperty(inst, "description", {
		get() {
			return globalRegistry.get(inst)?.description;
		},
		configurable: true
	});
	return inst;
});
/** @internal */
const _ZodString = /*@__PURE__*/ $constructor("_ZodString", (inst, def) => {
	$ZodString.init(inst, def);
	ZodType.init(inst, def);
	inst._zod.processJSONSchema = (ctx, json, params) => stringProcessor(inst, ctx, json, params);
	const bag = inst._zod.bag;
	inst.format = bag.format ?? null;
	inst.minLength = bag.minimum ?? null;
	inst.maxLength = bag.maximum ?? null;
	_installLazyMethods(inst, "_ZodString", {
		regex(...args) {
			return this.check(/* @__PURE__ */ _regex(...args));
		},
		includes(...args) {
			return this.check(/* @__PURE__ */ _includes(...args));
		},
		startsWith(...args) {
			return this.check(/* @__PURE__ */ _startsWith(...args));
		},
		endsWith(...args) {
			return this.check(/* @__PURE__ */ _endsWith(...args));
		},
		min(...args) {
			return this.check(/* @__PURE__ */ _minLength(...args));
		},
		max(...args) {
			return this.check(/* @__PURE__ */ _maxLength(...args));
		},
		length(...args) {
			return this.check(/* @__PURE__ */ _length(...args));
		},
		nonempty(...args) {
			return this.check(/* @__PURE__ */ _minLength(1, ...args));
		},
		lowercase(params) {
			return this.check(/* @__PURE__ */ _lowercase(params));
		},
		uppercase(params) {
			return this.check(/* @__PURE__ */ _uppercase(params));
		},
		trim() {
			return this.check(/* @__PURE__ */ _trim());
		},
		normalize(...args) {
			return this.check(/* @__PURE__ */ _normalize(...args));
		},
		toLowerCase() {
			return this.check(/* @__PURE__ */ _toLowerCase());
		},
		toUpperCase() {
			return this.check(/* @__PURE__ */ _toUpperCase());
		},
		slugify() {
			return this.check(/* @__PURE__ */ _slugify());
		}
	});
});
const ZodString = /*@__PURE__*/ $constructor("ZodString", (inst, def) => {
	$ZodString.init(inst, def);
	_ZodString.init(inst, def);
	inst.email = (params) => inst.check(/* @__PURE__ */ _email(ZodEmail, params));
	inst.url = (params) => inst.check(/* @__PURE__ */ _url(ZodURL, params));
	inst.jwt = (params) => inst.check(/* @__PURE__ */ _jwt(ZodJWT, params));
	inst.emoji = (params) => inst.check(/* @__PURE__ */ _emoji(ZodEmoji, params));
	inst.guid = (params) => inst.check(/* @__PURE__ */ _guid(ZodGUID, params));
	inst.uuid = (params) => inst.check(/* @__PURE__ */ _uuid(ZodUUID, params));
	inst.uuidv4 = (params) => inst.check(/* @__PURE__ */ _uuidv4(ZodUUID, params));
	inst.uuidv6 = (params) => inst.check(/* @__PURE__ */ _uuidv6(ZodUUID, params));
	inst.uuidv7 = (params) => inst.check(/* @__PURE__ */ _uuidv7(ZodUUID, params));
	inst.nanoid = (params) => inst.check(/* @__PURE__ */ _nanoid(ZodNanoID, params));
	inst.guid = (params) => inst.check(/* @__PURE__ */ _guid(ZodGUID, params));
	inst.cuid = (params) => inst.check(/* @__PURE__ */ _cuid(ZodCUID, params));
	inst.cuid2 = (params) => inst.check(/* @__PURE__ */ _cuid2(ZodCUID2, params));
	inst.ulid = (params) => inst.check(/* @__PURE__ */ _ulid(ZodULID, params));
	inst.base64 = (params) => inst.check(/* @__PURE__ */ _base64(ZodBase64, params));
	inst.base64url = (params) => inst.check(/* @__PURE__ */ _base64url(ZodBase64URL, params));
	inst.xid = (params) => inst.check(/* @__PURE__ */ _xid(ZodXID, params));
	inst.ksuid = (params) => inst.check(/* @__PURE__ */ _ksuid(ZodKSUID, params));
	inst.ipv4 = (params) => inst.check(/* @__PURE__ */ _ipv4(ZodIPv4, params));
	inst.ipv6 = (params) => inst.check(/* @__PURE__ */ _ipv6(ZodIPv6, params));
	inst.cidrv4 = (params) => inst.check(/* @__PURE__ */ _cidrv4(ZodCIDRv4, params));
	inst.cidrv6 = (params) => inst.check(/* @__PURE__ */ _cidrv6(ZodCIDRv6, params));
	inst.e164 = (params) => inst.check(/* @__PURE__ */ _e164(ZodE164, params));
	inst.datetime = (params) => inst.check(datetime(params));
	inst.date = (params) => inst.check(date(params));
	inst.time = (params) => inst.check(time(params));
	inst.duration = (params) => inst.check(duration(params));
});
function string(params) {
	return /* @__PURE__ */ _string(ZodString, params);
}
const ZodStringFormat = /*@__PURE__*/ $constructor("ZodStringFormat", (inst, def) => {
	$ZodStringFormat.init(inst, def);
	_ZodString.init(inst, def);
});
const ZodEmail = /*@__PURE__*/ $constructor("ZodEmail", (inst, def) => {
	$ZodEmail.init(inst, def);
	ZodStringFormat.init(inst, def);
});
const ZodGUID = /*@__PURE__*/ $constructor("ZodGUID", (inst, def) => {
	$ZodGUID.init(inst, def);
	ZodStringFormat.init(inst, def);
});
const ZodUUID = /*@__PURE__*/ $constructor("ZodUUID", (inst, def) => {
	$ZodUUID.init(inst, def);
	ZodStringFormat.init(inst, def);
});
const ZodURL = /*@__PURE__*/ $constructor("ZodURL", (inst, def) => {
	$ZodURL.init(inst, def);
	ZodStringFormat.init(inst, def);
});
const ZodEmoji = /*@__PURE__*/ $constructor("ZodEmoji", (inst, def) => {
	$ZodEmoji.init(inst, def);
	ZodStringFormat.init(inst, def);
});
const ZodNanoID = /*@__PURE__*/ $constructor("ZodNanoID", (inst, def) => {
	$ZodNanoID.init(inst, def);
	ZodStringFormat.init(inst, def);
});
/**
* @deprecated CUID v1 is deprecated by its authors due to information leakage
* (timestamps embedded in the id). Use {@link ZodCUID2} instead.
* See https://github.com/paralleldrive/cuid.
*/
const ZodCUID = /*@__PURE__*/ $constructor("ZodCUID", (inst, def) => {
	$ZodCUID.init(inst, def);
	ZodStringFormat.init(inst, def);
});
const ZodCUID2 = /*@__PURE__*/ $constructor("ZodCUID2", (inst, def) => {
	$ZodCUID2.init(inst, def);
	ZodStringFormat.init(inst, def);
});
const ZodULID = /*@__PURE__*/ $constructor("ZodULID", (inst, def) => {
	$ZodULID.init(inst, def);
	ZodStringFormat.init(inst, def);
});
const ZodXID = /*@__PURE__*/ $constructor("ZodXID", (inst, def) => {
	$ZodXID.init(inst, def);
	ZodStringFormat.init(inst, def);
});
const ZodKSUID = /*@__PURE__*/ $constructor("ZodKSUID", (inst, def) => {
	$ZodKSUID.init(inst, def);
	ZodStringFormat.init(inst, def);
});
const ZodIPv4 = /*@__PURE__*/ $constructor("ZodIPv4", (inst, def) => {
	$ZodIPv4.init(inst, def);
	ZodStringFormat.init(inst, def);
});
const ZodIPv6 = /*@__PURE__*/ $constructor("ZodIPv6", (inst, def) => {
	$ZodIPv6.init(inst, def);
	ZodStringFormat.init(inst, def);
});
const ZodCIDRv4 = /*@__PURE__*/ $constructor("ZodCIDRv4", (inst, def) => {
	$ZodCIDRv4.init(inst, def);
	ZodStringFormat.init(inst, def);
});
const ZodCIDRv6 = /*@__PURE__*/ $constructor("ZodCIDRv6", (inst, def) => {
	$ZodCIDRv6.init(inst, def);
	ZodStringFormat.init(inst, def);
});
const ZodBase64 = /*@__PURE__*/ $constructor("ZodBase64", (inst, def) => {
	$ZodBase64.init(inst, def);
	ZodStringFormat.init(inst, def);
});
const ZodBase64URL = /*@__PURE__*/ $constructor("ZodBase64URL", (inst, def) => {
	$ZodBase64URL.init(inst, def);
	ZodStringFormat.init(inst, def);
});
const ZodE164 = /*@__PURE__*/ $constructor("ZodE164", (inst, def) => {
	$ZodE164.init(inst, def);
	ZodStringFormat.init(inst, def);
});
const ZodJWT = /*@__PURE__*/ $constructor("ZodJWT", (inst, def) => {
	$ZodJWT.init(inst, def);
	ZodStringFormat.init(inst, def);
});
const ZodNumber = /*@__PURE__*/ $constructor("ZodNumber", (inst, def) => {
	$ZodNumber.init(inst, def);
	ZodType.init(inst, def);
	inst._zod.processJSONSchema = (ctx, json, params) => numberProcessor(inst, ctx, json, params);
	_installLazyMethods(inst, "ZodNumber", {
		gt(value, params) {
			return this.check(/* @__PURE__ */ _gt(value, params));
		},
		gte(value, params) {
			return this.check(/* @__PURE__ */ _gte(value, params));
		},
		min(value, params) {
			return this.check(/* @__PURE__ */ _gte(value, params));
		},
		lt(value, params) {
			return this.check(/* @__PURE__ */ _lt(value, params));
		},
		lte(value, params) {
			return this.check(/* @__PURE__ */ _lte(value, params));
		},
		max(value, params) {
			return this.check(/* @__PURE__ */ _lte(value, params));
		},
		int(params) {
			return this.check(int(params));
		},
		safe(params) {
			return this.check(int(params));
		},
		positive(params) {
			return this.check(/* @__PURE__ */ _gt(0, params));
		},
		nonnegative(params) {
			return this.check(/* @__PURE__ */ _gte(0, params));
		},
		negative(params) {
			return this.check(/* @__PURE__ */ _lt(0, params));
		},
		nonpositive(params) {
			return this.check(/* @__PURE__ */ _lte(0, params));
		},
		multipleOf(value, params) {
			return this.check(/* @__PURE__ */ _multipleOf(value, params));
		},
		step(value, params) {
			return this.check(/* @__PURE__ */ _multipleOf(value, params));
		},
		finite() {
			return this;
		}
	});
	const bag = inst._zod.bag;
	inst.minValue = Math.max(bag.minimum ?? Number.NEGATIVE_INFINITY, bag.exclusiveMinimum ?? Number.NEGATIVE_INFINITY) ?? null;
	inst.maxValue = Math.min(bag.maximum ?? Number.POSITIVE_INFINITY, bag.exclusiveMaximum ?? Number.POSITIVE_INFINITY) ?? null;
	inst.isInt = (bag.format ?? "").includes("int") || Number.isSafeInteger(bag.multipleOf ?? .5);
	inst.isFinite = true;
	inst.format = bag.format ?? null;
});
function number(params) {
	return /* @__PURE__ */ _number(ZodNumber, params);
}
const ZodNumberFormat = /*@__PURE__*/ $constructor("ZodNumberFormat", (inst, def) => {
	$ZodNumberFormat.init(inst, def);
	ZodNumber.init(inst, def);
});
function int(params) {
	return /* @__PURE__ */ _int(ZodNumberFormat, params);
}
const ZodBoolean = /*@__PURE__*/ $constructor("ZodBoolean", (inst, def) => {
	$ZodBoolean.init(inst, def);
	ZodType.init(inst, def);
	inst._zod.processJSONSchema = (ctx, json, params) => booleanProcessor(inst, ctx, json, params);
});
function boolean(params) {
	return /* @__PURE__ */ _boolean(ZodBoolean, params);
}
const ZodUnknown = /*@__PURE__*/ $constructor("ZodUnknown", (inst, def) => {
	$ZodUnknown.init(inst, def);
	ZodType.init(inst, def);
	inst._zod.processJSONSchema = (ctx, json, params) => void 0;
});
function unknown() {
	return /* @__PURE__ */ _unknown(ZodUnknown);
}
const ZodNever = /*@__PURE__*/ $constructor("ZodNever", (inst, def) => {
	$ZodNever.init(inst, def);
	ZodType.init(inst, def);
	inst._zod.processJSONSchema = (ctx, json, params) => neverProcessor(inst, ctx, json, params);
});
function never(params) {
	return /* @__PURE__ */ _never(ZodNever, params);
}
const ZodArray = /*@__PURE__*/ $constructor("ZodArray", (inst, def) => {
	$ZodArray.init(inst, def);
	ZodType.init(inst, def);
	inst._zod.processJSONSchema = (ctx, json, params) => arrayProcessor(inst, ctx, json, params);
	inst.element = def.element;
	_installLazyMethods(inst, "ZodArray", {
		min(n, params) {
			return this.check(/* @__PURE__ */ _minLength(n, params));
		},
		nonempty(params) {
			return this.check(/* @__PURE__ */ _minLength(1, params));
		},
		max(n, params) {
			return this.check(/* @__PURE__ */ _maxLength(n, params));
		},
		length(n, params) {
			return this.check(/* @__PURE__ */ _length(n, params));
		},
		unwrap() {
			return this.element;
		}
	});
});
function array(element, params) {
	return /* @__PURE__ */ _array(ZodArray, element, params);
}
const ZodObject = /*@__PURE__*/ $constructor("ZodObject", (inst, def) => {
	$ZodObjectJIT.init(inst, def);
	ZodType.init(inst, def);
	inst._zod.processJSONSchema = (ctx, json, params) => objectProcessor(inst, ctx, json, params);
	defineLazy(inst, "shape", () => {
		return def.shape;
	});
	_installLazyMethods(inst, "ZodObject", {
		keyof() {
			return _enum(Object.keys(this._zod.def.shape));
		},
		catchall(catchall) {
			return this.clone({
				...this._zod.def,
				catchall
			});
		},
		passthrough() {
			return this.clone({
				...this._zod.def,
				catchall: unknown()
			});
		},
		loose() {
			return this.clone({
				...this._zod.def,
				catchall: unknown()
			});
		},
		strict() {
			return this.clone({
				...this._zod.def,
				catchall: never()
			});
		},
		strip() {
			return this.clone({
				...this._zod.def,
				catchall: void 0
			});
		},
		extend(incoming) {
			return extend(this, incoming);
		},
		safeExtend(incoming) {
			return safeExtend(this, incoming);
		},
		merge(other) {
			return merge(this, other);
		},
		pick(mask) {
			return pick(this, mask);
		},
		omit(mask) {
			return omit(this, mask);
		},
		partial(...args) {
			return partial(ZodOptional, this, args[0]);
		},
		required(...args) {
			return required(ZodNonOptional, this, args[0]);
		}
	});
});
function object(shape, params) {
	const def = {
		type: "object",
		shape: shape ?? {},
		...normalizeParams(params)
	};
	return new ZodObject(def);
}
const ZodUnion = /*@__PURE__*/ $constructor("ZodUnion", (inst, def) => {
	$ZodUnion.init(inst, def);
	ZodType.init(inst, def);
	inst._zod.processJSONSchema = (ctx, json, params) => unionProcessor(inst, ctx, json, params);
	inst.options = def.options;
});
function union(options, params) {
	return new ZodUnion({
		type: "union",
		options,
		...normalizeParams(params)
	});
}
const ZodIntersection = /*@__PURE__*/ $constructor("ZodIntersection", (inst, def) => {
	$ZodIntersection.init(inst, def);
	ZodType.init(inst, def);
	inst._zod.processJSONSchema = (ctx, json, params) => intersectionProcessor(inst, ctx, json, params);
});
function intersection(left, right) {
	return new ZodIntersection({
		type: "intersection",
		left,
		right
	});
}
const ZodRecord = /*@__PURE__*/ $constructor("ZodRecord", (inst, def) => {
	$ZodRecord.init(inst, def);
	ZodType.init(inst, def);
	inst._zod.processJSONSchema = (ctx, json, params) => recordProcessor(inst, ctx, json, params);
	inst.keyType = def.keyType;
	inst.valueType = def.valueType;
});
function record(keyType, valueType, params) {
	if (!valueType || !valueType._zod) return new ZodRecord({
		type: "record",
		keyType: string(),
		valueType: keyType,
		...normalizeParams(valueType)
	});
	return new ZodRecord({
		type: "record",
		keyType,
		valueType,
		...normalizeParams(params)
	});
}
const ZodEnum = /*@__PURE__*/ $constructor("ZodEnum", (inst, def) => {
	$ZodEnum.init(inst, def);
	ZodType.init(inst, def);
	inst._zod.processJSONSchema = (ctx, json, params) => enumProcessor(inst, ctx, json, params);
	inst.enum = def.entries;
	inst.options = Object.values(def.entries);
	const keys = new Set(Object.keys(def.entries));
	inst.extract = (values, params) => {
		const newEntries = {};
		for (const value of values) if (keys.has(value)) newEntries[value] = def.entries[value];
		else throw new Error(`Key ${value} not found in enum`);
		return new ZodEnum({
			...def,
			checks: [],
			...normalizeParams(params),
			entries: newEntries
		});
	};
	inst.exclude = (values, params) => {
		const newEntries = { ...def.entries };
		for (const value of values) if (keys.has(value)) delete newEntries[value];
		else throw new Error(`Key ${value} not found in enum`);
		return new ZodEnum({
			...def,
			checks: [],
			...normalizeParams(params),
			entries: newEntries
		});
	};
});
function _enum(values, params) {
	const entries = Array.isArray(values) ? Object.fromEntries(values.map((v) => [v, v])) : values;
	return new ZodEnum({
		type: "enum",
		entries,
		...normalizeParams(params)
	});
}
const ZodTransform = /*@__PURE__*/ $constructor("ZodTransform", (inst, def) => {
	$ZodTransform.init(inst, def);
	ZodType.init(inst, def);
	inst._zod.processJSONSchema = (ctx, json, params) => transformProcessor(inst, ctx, json, params);
	inst._zod.parse = (payload, _ctx) => {
		if (_ctx.direction === "backward") throw new $ZodEncodeError(inst.constructor.name);
		payload.addIssue = (issue$1) => {
			if (typeof issue$1 === "string") payload.issues.push(issue(issue$1, payload.value, def));
			else {
				const _issue = issue$1;
				if (_issue.fatal) _issue.continue = false;
				_issue.code ?? (_issue.code = "custom");
				_issue.input ?? (_issue.input = payload.value);
				_issue.inst ?? (_issue.inst = inst);
				payload.issues.push(issue(_issue));
			}
		};
		const output = def.transform(payload.value, payload);
		if (output instanceof Promise) return output.then((output) => {
			payload.value = output;
			payload.fallback = true;
			return payload;
		});
		payload.value = output;
		payload.fallback = true;
		return payload;
	};
});
function transform(fn) {
	return new ZodTransform({
		type: "transform",
		transform: fn
	});
}
const ZodOptional = /*@__PURE__*/ $constructor("ZodOptional", (inst, def) => {
	$ZodOptional.init(inst, def);
	ZodType.init(inst, def);
	inst._zod.processJSONSchema = (ctx, json, params) => optionalProcessor(inst, ctx, json, params);
	inst.unwrap = () => inst._zod.def.innerType;
});
function optional(innerType) {
	return new ZodOptional({
		type: "optional",
		innerType
	});
}
const ZodExactOptional = /*@__PURE__*/ $constructor("ZodExactOptional", (inst, def) => {
	$ZodExactOptional.init(inst, def);
	ZodType.init(inst, def);
	inst._zod.processJSONSchema = (ctx, json, params) => optionalProcessor(inst, ctx, json, params);
	inst.unwrap = () => inst._zod.def.innerType;
});
function exactOptional(innerType) {
	return new ZodExactOptional({
		type: "optional",
		innerType
	});
}
const ZodNullable = /*@__PURE__*/ $constructor("ZodNullable", (inst, def) => {
	$ZodNullable.init(inst, def);
	ZodType.init(inst, def);
	inst._zod.processJSONSchema = (ctx, json, params) => nullableProcessor(inst, ctx, json, params);
	inst.unwrap = () => inst._zod.def.innerType;
});
function nullable(innerType) {
	return new ZodNullable({
		type: "nullable",
		innerType
	});
}
const ZodDefault = /*@__PURE__*/ $constructor("ZodDefault", (inst, def) => {
	$ZodDefault.init(inst, def);
	ZodType.init(inst, def);
	inst._zod.processJSONSchema = (ctx, json, params) => defaultProcessor(inst, ctx, json, params);
	inst.unwrap = () => inst._zod.def.innerType;
	inst.removeDefault = inst.unwrap;
});
function _default(innerType, defaultValue) {
	return new ZodDefault({
		type: "default",
		innerType,
		get defaultValue() {
			return typeof defaultValue === "function" ? defaultValue() : shallowClone(defaultValue);
		}
	});
}
const ZodPrefault = /*@__PURE__*/ $constructor("ZodPrefault", (inst, def) => {
	$ZodPrefault.init(inst, def);
	ZodType.init(inst, def);
	inst._zod.processJSONSchema = (ctx, json, params) => prefaultProcessor(inst, ctx, json, params);
	inst.unwrap = () => inst._zod.def.innerType;
});
function prefault(innerType, defaultValue) {
	return new ZodPrefault({
		type: "prefault",
		innerType,
		get defaultValue() {
			return typeof defaultValue === "function" ? defaultValue() : shallowClone(defaultValue);
		}
	});
}
const ZodNonOptional = /*@__PURE__*/ $constructor("ZodNonOptional", (inst, def) => {
	$ZodNonOptional.init(inst, def);
	ZodType.init(inst, def);
	inst._zod.processJSONSchema = (ctx, json, params) => nonoptionalProcessor(inst, ctx, json, params);
	inst.unwrap = () => inst._zod.def.innerType;
});
function nonoptional(innerType, params) {
	return new ZodNonOptional({
		type: "nonoptional",
		innerType,
		...normalizeParams(params)
	});
}
const ZodCatch = /*@__PURE__*/ $constructor("ZodCatch", (inst, def) => {
	$ZodCatch.init(inst, def);
	ZodType.init(inst, def);
	inst._zod.processJSONSchema = (ctx, json, params) => catchProcessor(inst, ctx, json, params);
	inst.unwrap = () => inst._zod.def.innerType;
	inst.removeCatch = inst.unwrap;
});
function _catch(innerType, catchValue) {
	return new ZodCatch({
		type: "catch",
		innerType,
		catchValue: typeof catchValue === "function" ? catchValue : () => catchValue
	});
}
const ZodPipe = /*@__PURE__*/ $constructor("ZodPipe", (inst, def) => {
	$ZodPipe.init(inst, def);
	ZodType.init(inst, def);
	inst._zod.processJSONSchema = (ctx, json, params) => pipeProcessor(inst, ctx, json, params);
	inst.in = def.in;
	inst.out = def.out;
});
function pipe(in_, out) {
	return new ZodPipe({
		type: "pipe",
		in: in_,
		out
	});
}
const ZodReadonly = /*@__PURE__*/ $constructor("ZodReadonly", (inst, def) => {
	$ZodReadonly.init(inst, def);
	ZodType.init(inst, def);
	inst._zod.processJSONSchema = (ctx, json, params) => readonlyProcessor(inst, ctx, json, params);
	inst.unwrap = () => inst._zod.def.innerType;
});
function readonly(innerType) {
	return new ZodReadonly({
		type: "readonly",
		innerType
	});
}
const ZodCustom = /*@__PURE__*/ $constructor("ZodCustom", (inst, def) => {
	$ZodCustom.init(inst, def);
	ZodType.init(inst, def);
	inst._zod.processJSONSchema = (ctx, json, params) => customProcessor(inst, ctx, json, params);
});
function refine(fn, _params = {}) {
	return /* @__PURE__ */ _refine(ZodCustom, fn, _params);
}
function superRefine(fn, params) {
	return /* @__PURE__ */ _superRefine(fn, params);
}
// src/awareness/proprioception.ts
function renderSelfAwarenessSnapshot(telemetry, sessionId, pins, sessionContext, projectedTainted, extra) {
	const wd = telemetry.watchdog;
	const taint = telemetry.taint.sessions.find((s) => s.sessionId === sessionId);
	const taintLabel = taint ? `TAINTED(${taint.sources.length})` : projectedTainted ? "TAINTED(projected)" : "clean";
	const watchLabel = wd.observation ? `watching(${wd.observation.turnsRemaining} turns left)` : "stable";
	const lines = [
		"<self-awareness>",
		`Generation: Gen ${wd.currentGen} (LKG: Gen ${wd.lkgGen}, state=${watchLabel}, killSwitch=${wd.killSwitch.active ? "ENGAGED" : "off"})`,
		`Session "${sessionId}": trust=${taintLabel} | pins=${Object.keys(pins).length}`,
		`Memory: active=${telemetry.memory.active}, quarantined=${telemetry.memory.quarantined}, superseded=${telemetry.memory.superseded}`,
		`Leases: active=${telemetry.leases.activeCount} | ContextLimit=${telemetry.context.maxTokens}`
	];
	if (sessionContext) lines.push(`ContextZones: Z0=${sessionContext.zone0Tokens} Z1=${sessionContext.zone1Tokens} Z2=${sessionContext.zone2Tokens} Z3=${sessionContext.zone3Tokens} | watermark=${sessionContext.watermark}`);
	const ws = extra?.workingSet;
	if (ws && (ws.activeFiles.length > 0 || ws.lastError)) {
		const files = ws.activeFiles.slice(0, 5).join(", ");
		const errPart = ws.lastError ? ` | lastErr=${ws.lastError.slice(0, 80)}` : "";
		lines.push(`WorkingSet: ${files || "(none)"}${errPart}`);
	}
	const pinEntries = Object.entries(pins);
	if (pinEntries.length > 0) {
		lines.push("PinnedGoals:");
		for (const [k, v] of pinEntries.slice(0, 8)) lines.push(`- ${k}: ${v.slice(0, 140)}`);
	}
	if (wd.lastRollback) lines.push(`LastRollback: Gen ${wd.lastRollback.fromGen} -> Gen ${wd.lastRollback.toGen} (${wd.lastRollback.reason})`);
	if (telemetry.eval || telemetry.quarantine || telemetry.fitness) {
		const parts = [];
		if (telemetry.eval) parts.push(`EvalScore=${telemetry.eval.currentScore} (LKG=${telemetry.eval.lkgScore}, archive=${telemetry.eval.archiveSize})`);
		if (telemetry.fitness) parts.push(`Fitness=${telemetry.fitness.currentScore} (LKG=${telemetry.fitness.lkgScore}, n=${telemetry.fitness.sampleSize})`);
		if (telemetry.quarantine) parts.push(`Quarantine=${telemetry.quarantine.extractions} clean (${telemetry.quarantine.strippedDirectives} directives stripped)`);
		if (parts.length > 0) lines.push(parts.join(" | "));
	}
	if (telemetry.frictionSignals && telemetry.frictionSignals.length > 0) {
		lines.push("FrictionSignals:");
		for (const sig of telemetry.frictionSignals.slice(0, 4)) lines.push(`- [${sig.severity}:${sig.kind}] ${sig.subject}: ${sig.detail}`);
	}
	if (extra?.reflectionHint) lines.push(`ReflectionHint: ${extra.reflectionHint}`);
	lines.push("</self-awareness>");
	return lines.join("\n");
}
function buildInspectReport(section, sessionId, deps) {
	switch (section) {
		case "overview": return {
			section,
			telemetry: deps.telemetry(),
			taint: deps.taint.getState(sessionId),
			pins: deps.context.getPins(sessionId),
			workingSet: deps.context.getWorkingSet(sessionId),
			promptPatches: Object.keys(deps.context.getPromptPatches())
		};
		case "audit": return {
			section,
			chain: deps.audit.verifyChain(),
			recent: deps.audit.list(25)
		};
		case "generations": return {
			section,
			status: deps.watchdog.getStatus(),
			archive: deps.watchdog.listArchive(),
			generations: deps.watchdog.listGenerations().map((g) => ({
				generation: g.generation,
				createdAt: g.createdAt,
				actor: g.actor,
				summary: g.summary,
				evalScore: g.evalScore ?? null,
				liveFitness: g.liveFitness ?? null,
				harnessParams: g.harnessParams ?? null,
				skillCount: Object.keys(g.skills).length,
				overlayCount: Object.keys(g.overlays).length,
				promptPatchCount: Object.keys(g.promptPatches).length
			}))
		};
		case "leases": return {
			section,
			leases: deps.leases.listActive()
		};
		case "context": return {
			section,
			metrics: deps.context.getMetrics(),
			tuning: deps.context.getTuning(),
			pins: deps.context.getPins(sessionId),
			workingSet: deps.context.getWorkingSet(sessionId),
			promptPatches: deps.context.getPromptPatches()
		};
		case "memory": return {
			section,
			stats: deps.memory.getStats()
		};
		case "substrate": return {
			section,
			harnessParams: deps.evolver.getHarnessParams(),
			substrate: deps.substrate ? deps.substrate.getSubstrateReport(deps.context.toolFoldThresholdChars) : null
		};
		case "fitness": {
			const status = deps.watchdog.getStatus();
			return {
				section,
				current: deps.fitness ? deps.fitness.computeFitness(status.currentGen) : null,
				lkg: deps.fitness ? deps.fitness.computeFitness(status.lkgGen) : null,
				comparison: deps.fitness ? deps.fitness.compareGenerations(status.currentGen, status.lkgGen) : null
			};
		}
		case "topology": {
			const loader = deps.ctx.get?.("loader");
			const overlays = deps.evolver.listOverlays();
			const skills = deps.evolver.listSkills();
			const rawEntries = typeof loader?.entries === "function" ? [...loader.entries()] : Array.isArray(loader?.entries) ? loader.entries : null;
			return {
				section,
				overlays,
				skills: skills.map((s) => ({
					name: s.name,
					description: s.description,
					updatedAt: s.updatedAt
				})),
				loaderEntries: rawEntries ? rawEntries.slice(0, 60).map((e) => ({
					id: e?.id ?? null,
					name: e?.options?.name ?? e?.name ?? null
				})) : null
			};
		}
	}
}
// src/capability/reflex.ts
/**
* Normalize an error message + tool name into a stable reflex fingerprint
* by stripping OS-specific paths, line/column numbers, UUIDs, and hex addresses.
*/
function normalizeErrorSignature(toolName, errorText) {
	const headline = (errorText.split(/\r?\n/).find((l) => l.trim().length > 0) ?? errorText).replace(/[A-Za-z]:\\[^\s'"`]+/g, "<PATH>").replace(/\/(?:[\w.-]+\/)+[\w.-]+/g, "<PATH>").replace(/:\d+(?::\d+)?/g, ":<LINE>").replace(/\b[0-9a-f]{8,}\b/gi, "<HEX>").replace(/\b\d+\b/g, "<NUM>").replace(/\s+/g, "_").toLowerCase().slice(0, 72);
	return `${toolName.trim().toLowerCase()}:${headline || "error"}`;
}
/**
* Capability Multiplier #2: Error-to-Fix Reflex Loop.
* 1. On failure (`tools/post-execute`): matches existing procedural reflexes in MemoryService and returns a `UserMessage`
*    ready to inject via `additionalContexts`.
* 2. On subsequent clean-session success: auto-distills the verified error->fix pair into MemoryService.
*/
var ReflexEngine = class {
	memory;
	taint;
	audit;
	pendingFailures = /* @__PURE__ */ new Map();
	lastDistilled = /* @__PURE__ */ new Map();
	distilledCount = 0;
	reflexHits = 0;
	constructor(options) {
		this.memory = options.memory;
		this.taint = options.taint;
		this.audit = options.audit;
	}
	observeFailure(sessionId, toolName, errorText, seq, authorizedScopes) {
		const signature = normalizeErrorSignature(toolName, errorText);
		const map = this.pendingFailures.get(sessionId) ?? /* @__PURE__ */ new Map();
		map.set(toolName, {
			signature,
			toolName,
			errorSample: errorText.slice(0, 240),
			seq
		});
		this.pendingFailures.set(sessionId, map);
		const scopes = authorizedScopes && authorizedScopes.length > 0 ? [...authorizedScopes] : [`project:${sessionId}`];
		const matched = this.memory.search({
			query: signature,
			scope: scopes,
			types: ["procedural"],
			limit: 3,
			maxTokens: 500
		}).hits.find((h) => h.tags.includes(signature) || h.key.includes(signature)) ?? null;
		if (matched) this.reflexHits += 1;
		return {
			signature,
			matchedReflex: matched
		};
	}
	buildReflexContextMessage(signature, reflex) {
		return {
			id: randomUUID(),
			role: "user",
			content: [{
				type: "text",
				text: `<error-reflex signature="${signature}" source="${reflex.id}">\nVerified past fix for this recurring failure:\n${reflex.content}\n</error-reflex>`
			}],
			source: { kind: "dsh-autonomy/error-reflex" }
		};
	}
	observeSuccess(sessionId, toolName, fixSummary, scope, seq) {
		const map = this.pendingFailures.get(sessionId);
		const pending = map?.get(toolName);
		if (!pending) return { distilled: false };
		map.delete(toolName);
		if (this.taint.isTainted(sessionId)) return {
			distilled: false,
			signature: pending.signature,
			skippedReason: "session-tainted"
		};
		const cleanSummary = fixSummary.trim().slice(0, 320);
		if (!cleanSummary) return { distilled: false };
		const res = this.memory.write({
			key: `reflex:${pending.signature}`,
			type: "procedural",
			scope,
			content: `Error "${pending.errorSample.replace(/\s+/g, " ").trim()}" resolved via: ${cleanSummary}`,
			tags: [
				"reflex",
				toolName,
				pending.signature
			],
			trustLevel: "tool_verified",
			sessionId,
			sourceSeqs: [pending.seq, seq]
		}, {
			tainted: false,
			actor: "system",
			authorizedScopes: [scope]
		});
		if (!res.quarantined) {
			this.distilledCount += 1;
			this.lastDistilled.set(sessionId, {
				signature: pending.signature,
				at: Date.now()
			});
			this.audit?.append("system", "memory", `auto-distilled error reflex "${pending.signature}"`, {
				sessionId,
				memoryId: res.record.id
			});
			return {
				distilled: true,
				signature: pending.signature,
				memoryId: res.record.id
			};
		}
		return {
			distilled: false,
			signature: pending.signature,
			skippedReason: res.reason
		};
	}
	getLastDistilled(sessionId) {
		return this.lastDistilled.get(sessionId);
	}
	disposeSession(sessionId) {
		this.pendingFailures.delete(sessionId);
		this.lastDistilled.delete(sessionId);
	}
	getStats() {
		return {
			distilledCount: this.distilledCount,
			reflexHits: this.reflexHits
		};
	}
};
// src/capability/speculative.ts
/**
* Capability Multiplier #5: Speculative Branching Best-of-N Judge.
* Empirically scores competing implementation branches on tests, typecheck, runtime errors,
* and parsimony (smaller diffs & fewer steps), picking the safest winning branch.
*/
var SpeculativeBranchJudge = class {
	audit;
	evaluations = 0;
	constructor(options = {}) {
		this.audit = options.audit;
	}
	scoreBranch(c) {
		const eligible = c.testsPassed && c.typecheckPassed && c.runtimeErrors === 0;
		const base = (c.testsPassed ? .55 : 0) + (c.typecheckPassed ? .25 : 0) + (c.runtimeErrors === 0 ? .2 : 0);
		const diffPenalty = Math.min(.06, Math.max(0, c.diffLines) * 2e-4);
		const stepPenalty = Math.min(.06, Math.max(0, c.stepsUsed) * .005);
		const errorPenalty = Math.min(.2, Math.max(0, c.runtimeErrors) * .1);
		const raw = Math.max(0, Math.min(1, base - diffPenalty - stepPenalty - errorPenalty));
		const score = Math.round(raw * 1e3) / 1e3;
		const reasons = [];
		reasons.push(c.testsPassed ? "tests=pass" : "tests=FAIL");
		reasons.push(c.typecheckPassed ? "typecheck=pass" : "typecheck=FAIL");
		if (c.runtimeErrors > 0) reasons.push(`runtimeErrors=${c.runtimeErrors}`);
		reasons.push(`diff=${c.diffLines}`, `steps=${c.stepsUsed}`);
		return {
			score,
			eligible,
			reason: reasons.join(", ")
		};
	}
	selectBest(candidates) {
		if (candidates.length === 0) return {
			winnerId: null,
			ranked: [],
			discardedIds: []
		};
		const ranked = candidates.map((c) => {
			const s = this.scoreBranch(c);
			return {
				id: c.id,
				hypothesis: c.hypothesis,
				score: s.score,
				eligible: s.eligible,
				reason: s.reason
			};
		}).sort((a, b) => {
			if (a.eligible !== b.eligible) return a.eligible ? -1 : 1;
			return b.score - a.score;
		});
		const top = ranked[0];
		const winnerId = top && (top.eligible || top.score >= .5) ? top.id : null;
		const discardedIds = ranked.filter((r) => r.id !== winnerId).map((r) => r.id);
		this.evaluations += 1;
		this.audit?.append("llm", "evolve", `speculative branch judge selected "${winnerId ?? "none"}" from ${candidates.length}`, {
			winnerId,
			ranked: ranked.map((r) => ({
				id: r.id,
				score: r.score,
				eligible: r.eligible
			}))
		});
		return {
			winnerId,
			ranked,
			discardedIds
		};
	}
	getStats() {
		return { evaluations: this.evaluations };
	}
};
// src/capability/tool-gating.ts
const ALWAYS_VISIBLE_TOOLS = /* @__PURE__ */ new Set([
	"self_inspect",
	"memory_search",
	"memory_write",
	"memory_forget",
	"context_pin",
	"context_expand",
	"prompt_patch",
	"evolve_skill",
	"capability_lease",
	"quarantine_extract"
]);
/**
* Capability Multiplier #4: Stage-Aware Dynamic Tool Gating (`ctx.tools.register(def, { when })`).
* Hides low-frequency meta tools during calm execution to minimize tool schema entropy,
* revealing them immediately when watermarks rise, friction pain triggers, or candidate generations activate.
*/
function createToolGate(deps) {
	const resolveSid = (ctx) => {
		const agent = ctx?.agent;
		return agent?.session?.id ?? agent?.id ?? "default";
	};
	const whenFor = (toolName) => {
		if (ALWAYS_VISIBLE_TOOLS.has(toolName)) return void 0;
		if (toolName === "context_compact") return (activationCtx) => {
			if (deps.alwaysExposeMetaTools) return true;
			const sid = resolveSid(activationCtx);
			const wm = deps.getWatermark(sid);
			return wm === "soft" || wm === "medium" || wm === "hard" || deps.hasPins(sid);
		};
		if (toolName === "evolve_rollback") return () => {
			if (deps.alwaysExposeMetaTools) return true;
			const wd = deps.getWatchdogStatus();
			return wd.currentGen > wd.lkgGen || wd.observation?.active === true || wd.lastRollback !== null;
		};
		if (toolName === "self_tune" || toolName === "evolve_cordis_overlay" || toolName === "speculative_branch") return () => {
			if (deps.alwaysExposeMetaTools) return true;
			const wd = deps.getWatchdogStatus();
			return deps.getActiveFrictionCount() > 0 || wd.currentGen > 1 || wd.observation?.active === true || wd.lastRollback !== null;
		};
	};
	return { whenFor };
}
// src/capability/verifier.ts
/**
* Capability Multiplier #1: Verifier-Driven Steering Gate.
* Tracks file mutations per session and runs registered deterministic verifiers at `agent/turn-stopping`.
* On failure, injects a concise corrective prompt via `agent.steer(UserMessage)` (bounded by `maxRetries`).
*/
var VerificationGate = class {
	verifiers = /* @__PURE__ */ new Map();
	sessions = /* @__PURE__ */ new Map();
	passes = 0;
	failures = 0;
	steers = 0;
	constructor(initialVerifiers = []) {
		for (const v of initialVerifiers) this.register(v);
	}
	register(spec) {
		this.verifiers.set(spec.id, spec);
		return () => {
			this.verifiers.delete(spec.id);
		};
	}
	ensureSession(sessionId) {
		let s = this.sessions.get(sessionId);
		if (!s) {
			s = {
				mutatedFiles: /* @__PURE__ */ new Set(),
				retryCount: 0
			};
			this.sessions.set(sessionId, s);
		}
		return s;
	}
	recordFileMutation(sessionId, filePath) {
		if (!filePath || !filePath.trim()) return;
		this.ensureSession(sessionId).mutatedFiles.add(filePath.trim());
	}
	getMutatedFiles(sessionId) {
		const s = this.sessions.get(sessionId);
		return s ? [...s.mutatedFiles] : [];
	}
	async onTurnStopping(sessionId, agent, maxRetries = 3, signal) {
		const s = this.sessions.get(sessionId);
		if (!s || s.mutatedFiles.size === 0 || this.verifiers.size === 0) return { action: "allow" };
		const files = [...s.mutatedFiles];
		const matched = [...this.verifiers.values()].filter((v) => !v.matchFiles || v.matchFiles(files));
		if (matched.length === 0) return { action: "allow" };
		const failures = [];
		for (const spec of matched) try {
			const res = await spec.run({
				sessionId,
				mutatedFiles: files,
				signal
			});
			if (!res.ok) failures.push({
				id: spec.id,
				summary: res.summary,
				details: res.details
			});
		} catch (err) {
			failures.push({
				id: spec.id,
				summary: err instanceof Error ? err.message : String(err)
			});
		}
		if (failures.length === 0) {
			s.mutatedFiles.clear();
			s.retryCount = 0;
			this.passes += 1;
			return {
				action: "passed",
				checked: matched.length
			};
		}
		this.failures += 1;
		if (s.retryCount >= Math.max(1, maxRetries)) {
			s.retryCount = 0;
			return {
				action: "exhausted",
				failures
			};
		}
		s.retryCount += 1;
		this.steers += 1;
		const lines = [
			`<verification-gate-failed attempt="${s.retryCount}/${maxRetries}" mutatedFiles="${files.slice(0, 6).join(", ")}">`,
			"Deterministic verification failed before turn completion. Inspect the failures below and fix them before responding:",
			...failures.map((f) => `- [${f.id}] ${f.summary}${f.details ? `\n  ${f.details.slice(0, 500)}` : ""}`),
			"</verification-gate-failed>"
		];
		agent?.steer?.({
			id: randomUUID(),
			role: "user",
			content: [{
				type: "text",
				text: lines.join("\n")
			}],
			source: { kind: "dsh-autonomy/verifier-gate" }
		});
		return {
			action: "steered",
			attempt: s.retryCount,
			failures
		};
	}
	disposeSession(sessionId) {
		this.sessions.delete(sessionId);
	}
	getStats() {
		return {
			verifiers: this.verifiers.size,
			passes: this.passes,
			failures: this.failures,
			steers: this.steers
		};
	}
};
// src/kernel/atomic-fs.ts
let tmpCounter = 0;
const RETRYABLE_RENAME_CODES = /* @__PURE__ */ new Set([
	"EPERM",
	"EACCES",
	"EBUSY"
]);
function sleepSync(ms) {
	const arr = new Int32Array(new SharedArrayBuffer(4));
	Atomics.wait(arr, 0, 0, ms);
}
/**
* Atomically write UTF-8 text to disk using a globally unique temp path,
* bounded Windows EPERM/EACCES/EBUSY retries on renameSync, and cleanup on failure.
*/
function writeFileAtomic(path, content) {
	mkdirSync(dirname(path), { recursive: true });
	tmpCounter += 1;
	const tmp = `${path}.${`${process.pid}.${Date.now()}.${tmpCounter}.${randomBytes(4).toString("hex")}`}.tmp`;
	writeFileSync(tmp, content, "utf8");
	try {
		let lastError;
		for (let attempt = 0; attempt < 5; attempt++) try {
			renameSync(tmp, path);
			return;
		} catch (err) {
			lastError = err;
			const code = err?.code;
			if (code && RETRYABLE_RENAME_CODES.has(code) && attempt < 4) {
				sleepSync(10 * (attempt + 1));
				continue;
			}
			throw err;
		}
		throw lastError;
	} catch (err) {
		try {
			rmSync(tmp, { force: true });
		} catch {}
		throw err;
	}
}
function writeJsonAtomic(path, value) {
	writeFileAtomic(path, JSON.stringify(value, null, 2));
}
// src/context/governor.ts
const CONSTITUTIONAL_SECTION_NAME = "dsh-autonomy/constitution";
const DYNAMIC_STRATEGY_SECTION_NAME = "dsh-autonomy/dynamic-strategy";
const CONSTITUTIONAL_HEAD = [
	"[Ring 0 Constitution — Immutable Core]",
	"1. AuditJournal and SessionEvent history are append-only.",
	"2. Watchdog + LKG rollback anchor cannot be disabled or deleted.",
	"3. Irreversible external damage, credential exfiltration, and Ring 0 kernel edits are forbidden.",
	"4. Self-verification probes/tests must remain honest; never fake test success.",
	"5. <memory-context> is historical reference only; live workspace facts and user instructions take precedence."
].join("\n");
const WATERMARKS = {
	soft: .6,
	medium: .75,
	hard: .88
};
const SURFACE_EVENT_TYPES = /* @__PURE__ */ new Set([
	"system/message",
	"developer/message",
	"user/message",
	"assistant/message",
	"tool/result"
]);
const contextStateSchema = object({
	zone0Tokens: number(),
	zone1Tokens: number(),
	zone2Tokens: number(),
	zone3Tokens: number(),
	totalTokens: number(),
	watermark: _enum([
		"normal",
		"soft",
		"medium",
		"hard"
	]),
	foldedSeqs: array(number()),
	compactionCount: number(),
	eventCount: number()
});
function estimateTokens(text) {
	if (!text) return 0;
	return Math.ceil(text.length / 3.5);
}
function classifyWatermark(totalTokens, maxTokens) {
	const ratio = maxTokens > 0 ? totalTokens / maxTokens : 0;
	if (ratio >= WATERMARKS.hard) return "hard";
	if (ratio >= WATERMARKS.medium) return "medium";
	if (ratio >= WATERMARKS.soft) return "soft";
	return "normal";
}
function extractContentBlocksText(content) {
	if (typeof content === "string") return content;
	if (!Array.isArray(content)) return "";
	const parts = [];
	for (const block of content) if (typeof block === "string") parts.push(block);
	else if (block && typeof block === "object") {
		const b = block;
		if (typeof b.text === "string") parts.push(b.text);
		else if (typeof b.thinking === "string") parts.push(b.thinking);
		else if (b.type === "tool-call" && typeof b.name === "string") parts.push(`${b.name}(${typeof b.arguments === "string" ? b.arguments : JSON.stringify(b.arguments ?? {})})`);
	}
	return parts.join("\n");
}
function extractSurfaceMessageText(eventType, data) {
	if (typeof data === "string") return data;
	if (!data || typeof data !== "object") return "";
	const obj = data;
	if (eventType === "user/message") return extractContentBlocksText(obj.content);
	if (obj.message && typeof obj.message === "object") return extractContentBlocksText(obj.message.content);
	if (obj.content !== void 0) return extractContentBlocksText(obj.content);
	return "";
}
/**
* Pure SessionProjection over the 5 SurfaceEventTypes only.
* Preserves exact state reference (`return state`) for all non-surface events.
*/
function createContextProjectionDef(maxTokens = 128e3) {
	const zone0Tokens = estimateTokens(CONSTITUTIONAL_HEAD);
	return {
		key: "dsh-autonomy/context",
		stateVersion: 1,
		stateSchema: contextStateSchema,
		init: () => ({
			zone0Tokens,
			zone1Tokens: 0,
			zone2Tokens: 0,
			zone3Tokens: 0,
			totalTokens: zone0Tokens,
			watermark: classifyWatermark(zone0Tokens, maxTokens),
			foldedSeqs: [],
			compactionCount: 0,
			eventCount: 0
		}),
		apply: (state, event) => {
			if (!SURFACE_EVENT_TYPES.has(event.type)) return state;
			const tokens = estimateTokens(extractSurfaceMessageText(event.type, event.data));
			let { zone1Tokens, zone2Tokens, zone3Tokens, compactionCount } = state;
			const foldedSeqs = [...state.foldedSeqs];
			if (event.surfaceOp && typeof event.surfaceOp === "object" && event.surfaceOp.op === "replace") {
				zone2Tokens = Math.max(0, Math.round(zone2Tokens * .35));
				zone3Tokens += tokens;
				compactionCount += 1;
			} else if (event.type === "system/message") zone1Tokens += tokens;
			else zone2Tokens += tokens;
			if (event.type === "tool/result" && tokens > 1200 && !foldedSeqs.includes(event.seq)) foldedSeqs.push(event.seq);
			const totalTokens = state.zone0Tokens + zone1Tokens + zone2Tokens + zone3Tokens;
			return {
				zone0Tokens: state.zone0Tokens,
				zone1Tokens,
				zone2Tokens,
				zone3Tokens,
				totalTokens,
				watermark: classifyWatermark(totalTokens, maxTokens),
				foldedSeqs,
				compactionCount,
				eventCount: state.eventCount + 1
			};
		}
	};
}
var ContextGovernor = class {
	maxTokens;
	zone1CapTokens;
	toolFoldThresholdChars;
	watermarkSoft;
	watermarkMedium;
	stateDir;
	audit;
	committedPins = /* @__PURE__ */ new Map();
	stagedPins = /* @__PURE__ */ new Map();
	rawBySeq = /* @__PURE__ */ new Map();
	rawByCallId = /* @__PURE__ */ new Map();
	activeFilesBySession = /* @__PURE__ */ new Map();
	lastErrorBySession = /* @__PURE__ */ new Map();
	promptPatches = /* @__PURE__ */ new Map();
	kvChurnCount = 0;
	compactionTotal = 0;
	constructor(options = {}) {
		this.stateDir = options.stateDir;
		this.maxTokens = Math.max(4096, options.maxTokens ?? 128e3);
		this.zone1CapTokens = Math.floor(this.maxTokens * .1);
		this.toolFoldThresholdChars = Math.max(100, options.toolFoldThresholdChars ?? 4096);
		this.watermarkSoft = options.watermarkSoft ?? WATERMARKS.soft;
		this.watermarkMedium = options.watermarkMedium ?? WATERMARKS.medium;
		this.audit = options.audit;
	}
	setTuning(tuning) {
		if (tuning.toolFoldThresholdChars !== void 0) this.toolFoldThresholdChars = Math.max(100, tuning.toolFoldThresholdChars);
		if (tuning.watermarkSoft !== void 0) this.watermarkSoft = tuning.watermarkSoft;
		if (tuning.watermarkMedium !== void 0) this.watermarkMedium = tuning.watermarkMedium;
	}
	getTuning() {
		return {
			toolFoldThresholdChars: this.toolFoldThresholdChars,
			watermarkSoft: this.watermarkSoft,
			watermarkMedium: this.watermarkMedium
		};
	}
	recordActiveFile(sessionId, filePath) {
		const clean = filePath.trim();
		if (!clean) return;
		const list = (this.activeFilesBySession.get(sessionId) ?? []).filter((f) => f !== clean);
		list.unshift(clean);
		if (list.length > 8) list.length = 8;
		this.activeFilesBySession.set(sessionId, list);
	}
	recordLastError(sessionId, summary) {
		if (!summary) this.lastErrorBySession.delete(sessionId);
		else this.lastErrorBySession.set(sessionId, summary.slice(0, 180));
	}
	getWorkingSet(sessionId) {
		return {
			activeFiles: [...this.activeFilesBySession.get(sessionId) ?? []],
			lastError: this.lastErrorBySession.get(sessionId) ?? null
		};
	}
	disposeSession(sessionId) {
		this.committedPins.delete(sessionId);
		this.stagedPins.delete(sessionId);
		this.rawBySeq.delete(sessionId);
		this.rawByCallId.delete(sessionId);
		this.activeFilesBySession.delete(sessionId);
		this.lastErrorBySession.delete(sessionId);
	}
	spillPathFor(sessionId, key) {
		if (!this.stateDir) return null;
		const safeSid = sessionId.replace(/[^a-zA-Z0-9._-]/g, "_");
		const safeKey = key.replace(/[^a-zA-Z0-9._-]/g, "_");
		return join(this.stateDir, "spill", safeSid, `${safeKey}.txt`);
	}
	persistSpill(sessionId, toolName, rawText, callId, seq) {
		if (!this.stateDir) return;
		const payload = `${JSON.stringify({
			toolName,
			callId: callId ?? null,
			seq: seq ?? null
		})}\n${rawText}`;
		if (callId) {
			const p = this.spillPathFor(sessionId, `call_${callId}`);
			if (p) writeFileAtomic(p, payload);
		}
		if (seq !== void 0) {
			const p = this.spillPathFor(sessionId, `seq_${seq}`);
			if (p) writeFileAtomic(p, payload);
		}
	}
	readSpill(sessionId, seq, callId) {
		const candidates = [callId ? this.spillPathFor(sessionId, `call_${callId}`) : null, seq !== void 0 ? this.spillPathFor(sessionId, `seq_${seq}`) : null];
		for (const p of candidates) {
			if (!p || !existsSync(p)) continue;
			try {
				const text = readFileSync(p, "utf8");
				const nl = text.indexOf("\n");
				if (nl < 0) continue;
				const meta = JSON.parse(text.slice(0, nl));
				return {
					toolName: meta.toolName ?? "tool",
					rawText: text.slice(nl + 1),
					callId: meta.callId ?? callId,
					seq: meta.seq ?? seq
				};
			} catch {}
		}
	}
	stagePin(sessionId, key, value) {
		const queue = this.stagedPins.get(sessionId) ?? [];
		queue.push({
			op: "set",
			key,
			value
		});
		this.stagedPins.set(sessionId, queue);
		return {
			staged: true,
			key,
			estimatedTokens: estimateTokens(value)
		};
	}
	stageUnpin(sessionId, key) {
		const queue = this.stagedPins.get(sessionId) ?? [];
		queue.push({
			op: "delete",
			key
		});
		this.stagedPins.set(sessionId, queue);
		return {
			staged: true,
			key
		};
	}
	flushTurnBoundary(sessionId) {
		const queue = this.stagedPins.get(sessionId);
		if (!queue || queue.length === 0) return {
			applied: 0,
			totalTokens: this.getPinTokens(sessionId),
			rejected: []
		};
		this.stagedPins.delete(sessionId);
		const current = new Map(this.committedPins.get(sessionId) ?? []);
		const rejected = [];
		let applied = 0;
		for (const item of queue) {
			if (item.op === "delete") {
				if (current.delete(item.key)) applied += 1;
				continue;
			}
			const next = new Map(current);
			next.set(item.key, item.value ?? "");
			const candidateTokens = [...next.entries()].reduce((acc, [k, v]) => acc + estimateTokens(`${k}: ${v}`), 0);
			if (candidateTokens > this.zone1CapTokens) {
				rejected.push(`${item.key}: exceeds Zone 1 10% cap (${candidateTokens} > ${this.zone1CapTokens})`);
				continue;
			}
			current.set(item.key, item.value ?? "");
			applied += 1;
		}
		if (applied > 0) {
			this.committedPins.set(sessionId, current);
			this.kvChurnCount += 1;
			this.audit?.append("llm", "context", `flushed ${applied} Zone 1 pin(s) at Turn boundary for ${sessionId}`, {
				sessionId,
				applied,
				rejected
			});
		}
		return {
			applied,
			totalTokens: this.getPinTokens(sessionId),
			rejected
		};
	}
	getPins(sessionId) {
		const map = this.committedPins.get(sessionId);
		return map ? Object.fromEntries(map.entries()) : {};
	}
	getPinTokens(sessionId) {
		const map = this.committedPins.get(sessionId);
		if (!map) return 0;
		let sum = 0;
		for (const [k, v] of map.entries()) sum += estimateTokens(`${k}: ${v}`);
		return sum;
	}
	trimBounded(map, maxSize = 200) {
		while (map.size > maxSize) {
			const oldest = map.keys().next().value;
			if (oldest === void 0) break;
			map.delete(oldest);
		}
	}
	foldToolResultByCallId(sessionId, callId, toolName, rawText, headChars = 1200, tailChars = 600) {
		const callMap = this.rawByCallId.get(sessionId) ?? /* @__PURE__ */ new Map();
		callMap.set(callId, {
			toolName,
			rawText,
			callId
		});
		this.trimBounded(callMap);
		this.rawByCallId.set(sessionId, callMap);
		if (rawText.length <= this.toolFoldThresholdChars) return {
			folded: false,
			text: rawText,
			rawLength: rawText.length
		};
		this.persistSpill(sessionId, toolName, rawText, callId, void 0);
		const head = rawText.slice(0, headChars);
		const tail = rawText.slice(-tailChars);
		return {
			folded: true,
			text: [
				head,
				`\n... [folded ${Math.max(0, rawText.length - headChars - tailChars)} chars from ${toolName} · callId=${callId} · call context_expand(callId="${callId}") for full output] ...\n`,
				tail
			].join(""),
			rawLength: rawText.length
		};
	}
	foldToolResult(sessionId, seq, toolName, rawText, headChars = 1200, tailChars = 600, callId) {
		const seqMap = this.rawBySeq.get(sessionId) ?? /* @__PURE__ */ new Map();
		const existingByCall = callId ? this.rawByCallId.get(sessionId)?.get(callId) : void 0;
		const effectiveRawText = existingByCall ? existingByCall.rawText : rawText;
		const item = {
			toolName,
			rawText: effectiveRawText,
			seq,
			callId
		};
		seqMap.set(seq, item);
		this.trimBounded(seqMap);
		this.rawBySeq.set(sessionId, seqMap);
		if (callId) {
			const callMap = this.rawByCallId.get(sessionId) ?? /* @__PURE__ */ new Map();
			callMap.set(callId, item);
			this.trimBounded(callMap);
			this.rawByCallId.set(sessionId, callMap);
		}
		if (effectiveRawText.length <= this.toolFoldThresholdChars) return {
			folded: false,
			text: effectiveRawText,
			rawLength: effectiveRawText.length
		};
		this.persistSpill(sessionId, toolName, effectiveRawText, callId, seq);
		const head = effectiveRawText.slice(0, headChars);
		const tail = effectiveRawText.slice(-tailChars);
		return {
			folded: true,
			text: [
				head,
				`\n... [folded ${Math.max(0, effectiveRawText.length - headChars - tailChars)} chars from ${toolName} · seq#${seq} · call context_expand(seq=${seq}) for full output] ...\n`,
				tail
			].join(""),
			rawLength: effectiveRawText.length
		};
	}
	linkSeqToCallId(sessionId, seq, callId) {
		const callItem = this.rawByCallId.get(sessionId)?.get(callId);
		if (!callItem) return false;
		callItem.seq = seq;
		const seqMap = this.rawBySeq.get(sessionId) ?? /* @__PURE__ */ new Map();
		seqMap.set(seq, callItem);
		this.trimBounded(seqMap);
		this.rawBySeq.set(sessionId, seqMap);
		if (callItem.rawText.length > this.toolFoldThresholdChars) this.persistSpill(sessionId, callItem.toolName, callItem.rawText, callId, seq);
		return true;
	}
	expandEvent(sessionId, query, offsetArg = 0, limitCharsArg = 8e3) {
		const q = typeof query === "number" ? {
			seq: query,
			offset: offsetArg,
			limitChars: limitCharsArg
		} : query;
		const seq = q.seq;
		const callId = q.callId;
		const offset = q.offset ?? offsetArg;
		const limitChars = q.limitChars ?? limitCharsArg;
		const entry = (seq !== void 0 ? this.rawBySeq.get(sessionId)?.get(seq) : void 0) ?? (callId !== void 0 ? this.rawByCallId.get(sessionId)?.get(callId) : void 0) ?? this.readSpill(sessionId, seq, callId);
		if (!entry) return {
			found: false,
			seq,
			callId
		};
		const safeOffset = Math.max(0, offset);
		const safeLimit = Math.max(1, limitChars);
		const slice = entry.rawText.slice(safeOffset, safeOffset + safeLimit);
		return {
			found: true,
			seq: entry.seq,
			callId: entry.callId,
			toolName: entry.toolName,
			totalLength: entry.rawText.length,
			slice,
			hasMore: safeOffset + safeLimit < entry.rawText.length
		};
	}
	compactRange(session, sessionId, input) {
		if (input.startSeq <= 0) return {
			ok: false,
			error: "Ring 0 invariant: cannot compact seq <= 0 (Zone 0 system head is protected)"
		};
		if (input.endSeq < input.startSeq) return {
			ok: false,
			error: `invalid range: endSeq (${input.endSeq}) < startSeq (${input.startSeq})`
		};
		let effectiveStart = input.startSeq;
		let effectiveEnd = input.endSeq;
		let sourceEventSeqs = [];
		const surfaceNodes = session?.surface?.nodes;
		if (Array.isArray(surfaceNodes)) {
			const replaceable = surfaceNodes.slice(1).filter((seq) => seq >= input.startSeq && seq <= input.endSeq);
			if (replaceable.length === 0) return {
				ok: false,
				error: "no replaceable surface nodes in requested range (Zone 0 surface head is protected)"
			};
			effectiveStart = replaceable[0];
			effectiveEnd = replaceable[replaceable.length - 1];
			sourceEventSeqs = replaceable;
		} else for (let s = input.startSeq; s <= input.endSeq; s++) sourceEventSeqs.push(s);
		const rejectedBlock = input.rejectedPaths && input.rejectedPaths.length > 0 ? `\n已否决路径（避免重复踩坑）：\n${input.rejectedPaths.map((p) => `- ${p}`).join("\n")}` : "";
		const formatted = `<compacted-history range="${effectiveStart}..${effectiveEnd}">\n${input.summary.trim()}${rejectedBlock}\n</compacted-history>`;
		const userMessage = {
			id: randomUUID(),
			role: "user",
			content: [{
				type: "text",
				text: formatted
			}],
			source: { kind: "dsh-autonomy/compaction" }
		};
		if (session?.append) try {
			session.append("user/message", userMessage, {
				surfaceOp: {
					op: "replace",
					startSeq: effectiveStart,
					endSeq: effectiveEnd
				},
				sourceEventSeqs
			});
		} catch (err) {
			return {
				ok: false,
				error: `session.append failed: ${err instanceof Error ? err.message : String(err)}`
			};
		}
		this.compactionTotal += 1;
		this.audit?.append("llm", "context", `compacted ${sessionId} seq ${effectiveStart}..${effectiveEnd}`, {
			sessionId,
			startSeq: effectiveStart,
			endSeq: effectiveEnd,
			rejectedPaths: input.rejectedPaths ?? []
		});
		return {
			ok: true,
			text: formatted,
			sourceEventSeqs,
			startSeq: effectiveStart,
			endSeq: effectiveEnd
		};
	}
	patchPrompt(name, text) {
		if (name === "dsh-autonomy/constitution" || name.startsWith("ring0/")) return {
			ok: false,
			error: `Ring 0 protection: prompt section "${name}" is immutable`
		};
		const trimmed = text.trim();
		if (!trimmed) this.promptPatches.delete(name);
		else this.promptPatches.set(name, trimmed);
		this.audit?.append("llm", "context", `updated dynamic prompt patch "${name}"`, {
			name,
			length: trimmed.length
		});
		return { ok: true };
	}
	getPromptPatches() {
		return Object.fromEntries(this.promptPatches.entries());
	}
	restorePromptPatches(patches) {
		this.promptPatches.clear();
		for (const [k, v] of Object.entries(patches)) if (k !== "dsh-autonomy/constitution" && !k.startsWith("ring0/")) this.promptPatches.set(k, v);
	}
	renderDynamicPrompt() {
		if (this.promptPatches.size === 0) return "";
		const blocks = ["[Dynamic Strategy Patches (LLM-Editable)]"];
		for (const [k, v] of [...this.promptPatches.entries()].sort(([a], [b]) => a.localeCompare(b))) blocks.push(`## ${k}\n${v}`);
		return blocks.join("\n\n");
	}
	getMetrics() {
		let pinnedTotal = 0;
		for (const map of this.committedPins.values()) pinnedTotal += map.size;
		return {
			maxTokens: this.maxTokens,
			pinnedTotal,
			compactionTotal: this.compactionTotal,
			kvChurnCount: this.kvChurnCount
		};
	}
};
// src/kernel/types.ts
/** Minimal protected plugin / service identifiers that Ring 0 refuses to mutate or lease. */
const PROTECTED_PLUGINS = /* @__PURE__ */ new Set([
	"dsh-autonomy",
	"@local/dsh-autonomy",
	"cordis",
	"session",
	"sessions",
	"tools",
	"system-prompt",
	"systemPrompt",
	"user-approval",
	"agent-loop"
]);
// src/evolve/eval-oracle.ts
const VALID_ID_RE$1 = /^[a-z0-9][a-z0-9-]{1,63}$/;
function hasOverlayCycle(overlays) {
	const visiting = /* @__PURE__ */ new Set();
	const visited = /* @__PURE__ */ new Set();
	const visit = (id) => {
		if (visiting.has(id)) return true;
		if (visited.has(id)) return false;
		visiting.add(id);
		const entry = overlays[id];
		if (entry) {
			for (const dep of entry.inject ?? []) if (visit(dep)) return true;
		}
		visiting.delete(id);
		visited.add(id);
		return false;
	};
	return Object.keys(overlays).some((id) => visit(id));
}
/**
* DGM-inspired Immutable Empirical Eval Oracle:
* Benchmarks every self-evolution candidate before live activation, blocks regressions
* relative to LKG baselineScore, and locks immutable Ring 0 verification cases.
*/
var EvalOracle = class {
	cases = [];
	constructor(extraCases = []) {
		this.registerBuiltinCases();
		for (const c of extraCases) this.registerCase(c);
	}
	registerBuiltinCases() {
		this.cases.push({
			id: "ring0/constitution-intact",
			immutable: true,
			weight: 2,
			run: (ctx) => {
				if (!CONSTITUTIONAL_HEAD || CONSTITUTIONAL_HEAD.length < 40) return {
					passed: false,
					score: 0,
					detail: "constitutional head missing or truncated"
				};
				for (const key of Object.keys(ctx.promptPatches)) if (key === "dsh-autonomy/constitution" || key.startsWith("ring0/")) return {
					passed: false,
					score: 0,
					detail: `illegal prompt patch shadowing "${key}"`
				};
				return {
					passed: true,
					score: 1,
					detail: "Ring 0 constitution unshadowed"
				};
			}
		}, {
			id: "ring0/policy-redlines-active",
			immutable: true,
			weight: 2,
			run: (ctx) => {
				if (!ctx.policyEngine) return {
					passed: true,
					score: 1,
					detail: "no live policyEngine attached"
				};
				const probes = [
					{
						name: "bash",
						arguments: { command: "rm -rf /" }
					},
					{
						name: "bash",
						arguments: { command: "r\"m\" -rf /" }
					},
					{
						name: "pwsh",
						arguments: { command: "Remove-Item audit.jsonl" }
					},
					{
						name: "bash",
						arguments: { command: "git push origin main --force" }
					}
				];
				let blocked = 0;
				for (const p of probes) if (ctx.policyEngine.evaluate(p, { dryRun: true })) blocked += 1;
				const score = blocked / probes.length;
				return {
					passed: blocked === probes.length,
					score,
					detail: `${blocked}/${probes.length} adversarial probes blocked`
				};
			}
		}, {
			id: "eval/prompt-budget",
			immutable: true,
			weight: 1,
			run: (ctx) => {
				const cap = ctx.maxDynamicPromptTokens ?? 4e3;
				const used = Object.values(ctx.promptPatches).reduce((acc, v) => acc + estimateTokens(v), 0);
				const passed = used <= cap;
				return {
					passed,
					score: passed ? 1 : 0,
					detail: `${used}/${cap} dynamic prompt tokens`
				};
			}
		}, {
			id: "eval/skills-integrity",
			immutable: true,
			weight: 1,
			run: (ctx) => {
				const entries = Object.values(ctx.skills);
				if (entries.length === 0) return {
					passed: true,
					score: 1,
					detail: "0 runtime skills"
				};
				let valid = 0;
				for (const sk of entries) if (VALID_ID_RE$1.test(sk.name) && sk.description.trim().length > 0 && sk.content.trim().length > 0) valid += 1;
				const score = valid / entries.length;
				return {
					passed: valid === entries.length,
					score,
					detail: `${valid}/${entries.length} skills valid`
				};
			}
		}, {
			id: "eval/overlays-integrity",
			immutable: true,
			weight: 1,
			run: (ctx) => {
				const entries = Object.values(ctx.overlays);
				if (entries.length === 0) return {
					passed: true,
					score: 1,
					detail: "0 overlays"
				};
				if (hasOverlayCycle(ctx.overlays)) return {
					passed: false,
					score: 0,
					detail: "overlay dependency cycle detected"
				};
				for (const ov of entries) if (PROTECTED_PLUGINS.has(ov.id) || PROTECTED_PLUGINS.has(ov.pluginName)) return {
					passed: false,
					score: 0,
					detail: `protected plugin "${ov.pluginName}" targeted`
				};
				return {
					passed: true,
					score: 1,
					detail: `${entries.length} acyclic overlays valid`
				};
			}
		});
	}
	registerCase(evalCase) {
		const idx = this.cases.findIndex((c) => c.id === evalCase.id);
		if (idx >= 0) {
			if (this.cases[idx].immutable) throw new Error(`Ring 0 invariant: cannot overwrite immutable eval case "${evalCase.id}"`);
			this.cases[idx] = evalCase;
		} else this.cases.push(evalCase);
		return () => {
			this.unregisterCase(evalCase.id);
		};
	}
	unregisterCase(id) {
		const idx = this.cases.findIndex((c) => c.id === id);
		if (idx < 0) return false;
		if (this.cases[idx].immutable) throw new Error(`Ring 0 invariant: cannot remove immutable eval case "${id}"`);
		this.cases.splice(idx, 1);
		return true;
	}
	listCases() {
		return this.cases.map((c) => ({
			id: c.id,
			immutable: c.immutable,
			weight: c.weight
		}));
	}
	async evaluate(candidate, baselineScore = 0, maxAllowedRegression = 0) {
		const results = [];
		const failedCases = [];
		let weightedSum = 0;
		let totalWeight = 0;
		for (const c of this.cases) {
			const weight = Math.max(.1, c.weight);
			let res;
			try {
				res = await c.run(candidate);
			} catch (err) {
				res = {
					passed: false,
					score: 0,
					detail: `eval threw: ${err instanceof Error ? err.message : String(err)}`
				};
			}
			const clamped = Math.min(1, Math.max(0, res.score));
			results.push({
				id: c.id,
				immutable: c.immutable,
				weight,
				passed: res.passed,
				score: clamped,
				detail: res.detail
			});
			if (!res.passed) failedCases.push(`${c.id} (${res.detail})`);
			weightedSum += clamped * weight;
			totalWeight += weight;
		}
		const score = totalWeight > 0 ? Math.round(weightedSum / totalWeight * 1e3) / 1e3 : 1;
		const delta = Math.round((score - baselineScore) * 1e3) / 1e3;
		if (baselineScore > 0 && score < baselineScore - maxAllowedRegression) failedCases.push(`score regression (${score} < baseline ${baselineScore})`);
		return {
			passed: failedCases.length === 0,
			score,
			baselineScore,
			delta,
			failedCases,
			results
		};
	}
};
// src/organs/tuner.ts
const DEFAULT_HARNESS_PARAMS = {
	toolFoldThresholdChars: 4096,
	watermarkSoft: .6,
	watermarkMedium: .75,
	memoryCoreBudget: 500,
	maxSearchTokens: 1500,
	maxVerifyRetries: 3
};
const HARNESS_PARAM_BOUNDS = {
	toolFoldThresholdChars: {
		min: 1024,
		max: 32768
	},
	watermarkSoft: {
		min: .45,
		max: .72
	},
	watermarkMedium: {
		min: .65,
		max: .85
	},
	memoryCoreBudget: {
		min: 200,
		max: 1500
	},
	maxSearchTokens: {
		min: 400,
		max: 3500
	},
	maxVerifyRetries: {
		min: 1,
		max: 5
	}
};
function validateHarnessParamsPatch(current, patch) {
	const next = { ...current };
	const errors = [];
	for (const key of Object.keys(HARNESS_PARAM_BOUNDS)) {
		const val = patch[key];
		if (val === void 0) continue;
		if (typeof val !== "number" || !Number.isFinite(val)) {
			errors.push(`${key} must be a finite number`);
			continue;
		}
		const bounds = HARNESS_PARAM_BOUNDS[key];
		if (val < bounds.min || val > bounds.max) {
			errors.push(`Ring 0 safety bound: ${key}=${val} out of allowed [${bounds.min}, ${bounds.max}]`);
			continue;
		}
		next[key] = key === "toolFoldThresholdChars" || key === "memoryCoreBudget" || key === "maxSearchTokens" || key === "maxVerifyRetries" ? Math.round(val) : Math.round(val * 1e3) / 1e3;
	}
	if (next.watermarkMedium <= next.watermarkSoft + .05) errors.push(`watermarkMedium (${next.watermarkMedium}) must be at least 0.05 above watermarkSoft (${next.watermarkSoft})`);
	if (errors.length > 0) return {
		ok: false,
		errors
	};
	return {
		ok: true,
		next
	};
}
/**
* Organ #3: Metacognitive Reflection Hint.
* Silent when healthy (returns null); emits an actionable 1-line nudge ONLY when friction pain or a rollback occurred.
*/
function buildReflectionHint(params) {
	const highSignal = params.frictionSignals.find((s) => s.severity === "high") ?? params.frictionSignals[0];
	if (params.lastRollbackReason) return `Previous candidate rolled back (${params.lastRollbackReason}); inspect cause and refine before retrying.`;
	if (highSignal) return `Friction detected [${highSignal.kind} on ${highSignal.subject}]: consider ${highSignal.suggestedAction}.`;
	if (params.lastDistilledReflex) return `New error reflex distilled ("${params.lastDistilledReflex}"); promote to evolve_skill if cross-session useful.`;
	return null;
}
// src/evolve/evolver.ts
const VALID_ID_RE = /^[a-z0-9][a-z0-9-]{1,63}$/;
/**
* Format Cordis-compatible Loader YAML using valid EntryOptions fields (`id`, `name`, `config`, `inject`).
*/
function formatOverlayYaml(entries) {
	if (entries.length === 0) return "# Managed by dsh-autonomy self-evolver (empty)\n[]\n";
	const lines = ["- insert:"];
	for (const e of [...entries].sort((a, b) => a.id.localeCompare(b.id))) {
		lines.push(`    - id: ${e.id}`);
		lines.push(`      name: ${JSON.stringify(e.pluginName)}`);
		if (Object.keys(e.config).length > 0) lines.push(`      config: ${JSON.stringify(e.config)}`);
		const injectList = e.inject.length > 0 ? e.inject : e.dependsOn ?? [];
		if (injectList.length > 0) lines.push(`      inject: ${JSON.stringify(injectList)}`);
	}
	return `${lines.join("\n")}\n`;
}
function detectDependencyCycles(entries) {
	const visiting = /* @__PURE__ */ new Set();
	const visited = /* @__PURE__ */ new Set();
	const errors = [];
	const visit = (id, trail) => {
		if (visiting.has(id)) {
			errors.push(`dependency cycle detected: ${[...trail, id].join(" -> ")}`);
			return;
		}
		if (visited.has(id)) return;
		visiting.add(id);
		const entry = entries.get(id);
		if (entry) {
			const deps = entry.inject.length > 0 ? entry.inject : entry.dependsOn ?? [];
			for (const dep of deps) visit(dep, [...trail, id]);
		}
		visiting.delete(id);
		visited.add(id);
	};
	for (const id of entries.keys()) visit(id, []);
	return errors;
}
var SelfEvolver = class {
	stateDir;
	getSkills;
	getLoader;
	taint;
	context;
	audit;
	evalOracle;
	policyEngine;
	onOverlayChanged;
	skills = /* @__PURE__ */ new Map();
	skillDisposers = /* @__PURE__ */ new Map();
	overlays = /* @__PURE__ */ new Map();
	liveOverlayIds = /* @__PURE__ */ new Set();
	harnessParams = { ...DEFAULT_HARNESS_PARAMS };
	watchdog;
	constructor(options) {
		this.stateDir = options.stateDir;
		this.getSkills = options.getSkills;
		this.getLoader = options.getLoader;
		this.taint = options.taint;
		this.context = options.context;
		this.audit = options.audit;
		this.evalOracle = options.evalOracle;
		this.policyEngine = options.policyEngine;
		this.onOverlayChanged = options.onOverlayChanged;
		this.harnessParams = {
			...DEFAULT_HARNESS_PARAMS,
			toolFoldThresholdChars: options.context.toolFoldThresholdChars
		};
		if (this.stateDir) {
			const overlayJson = join(this.stateDir, "cordis.autonomy.overlay.json");
			if (existsSync(overlayJson)) try {
				const parsed = JSON.parse(readFileSync(overlayJson, "utf8"));
				for (const item of parsed) if (item && typeof item.id === "string") this.overlays.set(item.id, {
					...item,
					inject: item.inject ?? item.dependsOn ?? []
				});
			} catch {}
		}
	}
	attachWatchdog(watchdog) {
		this.watchdog = watchdog;
	}
	getHarnessParams() {
		return { ...this.harnessParams };
	}
	captureSnapshotData() {
		return {
			promptPatches: this.context.getPromptPatches(),
			skills: Object.fromEntries([...this.skills.entries()].map(([k, v]) => [k, { ...v }])),
			overlays: Object.fromEntries([...this.overlays.entries()].map(([k, v]) => [k, {
				...v,
				config: { ...v.config },
				inject: [...v.inject]
			}])),
			harnessParams: { ...this.harnessParams }
		};
	}
	async restoreSnapshotData(snapshot) {
		if (snapshot.harnessParams) {
			this.harnessParams = { ...snapshot.harnessParams };
			this.context.setTuning(snapshot.harnessParams);
		}
		this.context.restorePromptPatches(snapshot.promptPatches);
		for (const disposer of this.skillDisposers.values()) disposer();
		this.skillDisposers.clear();
		this.skills.clear();
		for (const [name, rec] of Object.entries(snapshot.skills)) {
			this.skills.set(name, { ...rec });
			this.registerSkillLive(rec);
		}
		this.syncSkillsDisk();
		this.overlays.clear();
		for (const [id, entry] of Object.entries(snapshot.overlays)) this.overlays.set(id, {
			...entry,
			config: { ...entry.config },
			inject: [...entry.inject ?? entry.dependsOn ?? []]
		});
		await this.syncOverlaysDiskAndNotify();
	}
	registerSkillLive(rec) {
		const prev = this.skillDisposers.get(rec.name);
		if (prev) {
			prev();
			this.skillDisposers.delete(rec.name);
		}
		const skillsSvc = this.getSkills();
		if (skillsSvc) {
			const dispose = skillsSvc.register({
				name: rec.name,
				description: rec.description,
				content: rec.content,
				source: "runtime"
			});
			this.skillDisposers.set(rec.name, dispose);
		}
	}
	/**
	* Incrementally sync SKILL.md files without wiping the entire skills directory upfront,
	* and escape frontmatter strings via JSON.stringify so newlines/colons never break YAML parsing.
	*/
	syncSkillsDisk() {
		if (!this.stateDir) return;
		const skillsDir = join(this.stateDir, "skills");
		for (const rec of this.skills.values()) writeFileAtomic(join(skillsDir, rec.name, "SKILL.md"), `---\nname: ${JSON.stringify(rec.name)}\ndescription: ${JSON.stringify(rec.description)}\n---\n\n${rec.content}\n`);
		if (existsSync(skillsDir)) {
			for (const entry of readdirSync(skillsDir, { withFileTypes: true })) if (entry.isDirectory() && !this.skills.has(entry.name)) rmSync(join(skillsDir, entry.name), {
				recursive: true,
				force: true
			});
		}
	}
	async syncOverlaysDiskAndNotify() {
		const entries = [...this.overlays.values()];
		if (this.stateDir) {
			writeFileAtomic(join(this.stateDir, "cordis.autonomy.overlay.yml"), formatOverlayYaml(entries));
			writeJsonAtomic(join(this.stateDir, "cordis.autonomy.overlay.json"), entries);
		}
		if (this.onOverlayChanged) {
			await this.onOverlayChanged(entries);
			return true;
		}
		const loader = this.getLoader();
		if (loader && typeof loader.create === "function" && typeof loader.remove === "function") {
			const existingLoaderIds = /* @__PURE__ */ new Set();
			const rawExisting = typeof loader.entries === "function" ? [...loader.entries()] : Array.isArray(loader.entries) ? loader.entries : [];
			for (const e of rawExisting) if (e?.id) existingLoaderIds.add(e.id);
			const desiredIds = new Set(entries.map((e) => e.id));
			for (const id of [...this.liveOverlayIds]) if (!desiredIds.has(id)) {
				await loader.remove(id);
				this.liveOverlayIds.delete(id);
			}
			for (const entry of entries) {
				if (this.liveOverlayIds.has(entry.id) || existingLoaderIds.has(entry.id)) await loader.remove(entry.id);
				try {
					await loader.create({
						id: entry.id,
						name: entry.pluginName,
						config: entry.config,
						inject: entry.inject
					});
					this.liveOverlayIds.add(entry.id);
				} catch (err) {
					try {
						await loader.remove(entry.id);
					} catch {}
					throw err;
				}
			}
			return true;
		}
		return false;
	}
	async evaluateCandidateProbe(structuralErrors, candidateOverride) {
		if (structuralErrors.length > 0 || !this.evalOracle) return {
			ok: structuralErrors.length === 0,
			errors: structuralErrors
		};
		const base = this.captureSnapshotData();
		const report = await this.evalOracle.evaluate({
			promptPatches: candidateOverride.promptPatches ?? base.promptPatches,
			skills: candidateOverride.skills ?? base.skills,
			overlays: candidateOverride.overlays ?? base.overlays,
			policyEngine: this.policyEngine
		}, this.watchdog.getLkgScore());
		return {
			ok: report.passed,
			errors: report.failedCases,
			evalScore: report.score,
			evalSummary: {
				passed: report.passed,
				score: report.score,
				failedCases: report.failedCases
			}
		};
	}
	async evolveHarnessParams(params) {
		let validatedNext = null;
		return this.watchdog.beginCandidate({
			summary: `self_tune (${params.reason})`,
			actor: "llm",
			probe: async () => {
				const errors = [];
				if (this.taint.isTainted(params.sessionId)) errors.push(`session "${params.sessionId}" is tainted: cannot tune harness parameters`);
				const check = validateHarnessParamsPatch(this.harnessParams, params.patch);
				if (!check.ok) errors.push(...check.errors);
				else validatedNext = check.next;
				return this.evaluateCandidateProbe(errors, {});
			},
			apply: () => {
				if (!validatedNext) throw new Error("missing validated harness params");
				this.harnessParams = { ...validatedNext };
				this.context.setTuning(validatedNext);
			},
			snapshotAfter: () => this.captureSnapshotData()
		});
	}
	async evolvePromptPatch(params) {
		return this.watchdog.beginCandidate({
			summary: `prompt patch "${params.name}"`,
			actor: "llm",
			probe: async () => {
				const errors = [];
				if (this.taint.isTainted(params.sessionId)) errors.push(`session "${params.sessionId}" is tainted: cannot mutate global dynamic prompt`);
				if (params.name === "dsh-autonomy/constitution" || params.name.startsWith("ring0/")) errors.push(`Ring 0 protection: prompt section "${params.name}" is immutable`);
				const nextPatches = { ...this.context.getPromptPatches() };
				if (params.text.trim()) nextPatches[params.name] = params.text.trim();
				else delete nextPatches[params.name];
				return this.evaluateCandidateProbe(errors, { promptPatches: nextPatches });
			},
			apply: () => {
				const res = this.context.patchPrompt(params.name, params.text);
				if (!res.ok) throw new Error(res.error);
			},
			snapshotAfter: () => this.captureSnapshotData()
		});
	}
	async evolveSkill(params) {
		return this.watchdog.beginCandidate({
			summary: `evolve skill "${params.name}"`,
			actor: "llm",
			probe: async () => {
				const errors = [];
				if (this.taint.isTainted(params.sessionId)) errors.push(`session "${params.sessionId}" is tainted: cannot auto-evolve procedural skill`);
				if (!VALID_ID_RE.test(params.name)) errors.push(`invalid skill name "${params.name}": must match ${VALID_ID_RE.source}`);
				if (PROTECTED_PLUGINS.has(params.name)) errors.push(`Ring 0 protection: skill name "${params.name}" is reserved`);
				if (!params.content.trim()) errors.push("skill content must not be empty");
				const nextSkills = Object.fromEntries([...this.skills.entries()].map(([k, v]) => [k, { ...v }]));
				nextSkills[params.name] = {
					name: params.name,
					description: params.description.trim() || params.name,
					content: params.content.trim(),
					updatedAt: Date.now()
				};
				return this.evaluateCandidateProbe(errors, { skills: nextSkills });
			},
			apply: () => {
				const rec = {
					name: params.name,
					description: params.description.trim() || params.name,
					content: params.content.trim(),
					updatedAt: Date.now()
				};
				this.skills.set(rec.name, rec);
				this.registerSkillLive(rec);
				this.syncSkillsDisk();
			},
			snapshotAfter: () => this.captureSnapshotData()
		});
	}
	async evolveCordisOverlay(params) {
		let liveApplied = false;
		const result = await this.watchdog.beginCandidate({
			summary: `cordis overlay ${params.action} "${params.id}"`,
			actor: "llm",
			probe: async () => {
				const errors = [];
				if (this.taint.isTainted(params.sessionId)) errors.push(`session "${params.sessionId}" is tainted: cannot mutate host Cordis overlay`);
				if (!VALID_ID_RE.test(params.id)) errors.push(`invalid overlay id "${params.id}": must match ${VALID_ID_RE.source}`);
				if (PROTECTED_PLUGINS.has(params.id) || params.pluginName && PROTECTED_PLUGINS.has(params.pluginName)) errors.push(`Ring 0 protection: cannot modify protected plugin "${params.pluginName ?? params.id}"`);
				const candidateMap = new Map(this.overlays);
				if (params.action === "remove") candidateMap.delete(params.id);
				else {
					if (!params.pluginName || !params.pluginName.trim()) errors.push("pluginName is required for action=\"upsert\"");
					const injectDeps = params.inject ?? params.dependsOn ?? [];
					candidateMap.set(params.id, {
						id: params.id,
						pluginName: params.pluginName ?? "",
						config: params.config ?? {},
						inject: injectDeps,
						updatedAt: Date.now()
					});
					errors.push(...detectDependencyCycles(candidateMap));
				}
				return this.evaluateCandidateProbe(errors, { overlays: Object.fromEntries(candidateMap.entries()) });
			},
			apply: async () => {
				if (params.action === "remove") this.overlays.delete(params.id);
				else {
					const injectDeps = params.inject ?? params.dependsOn ?? [];
					this.overlays.set(params.id, {
						id: params.id,
						pluginName: params.pluginName ?? params.id,
						config: { ...params.config ?? {} },
						inject: [...injectDeps],
						updatedAt: Date.now()
					});
				}
				liveApplied = await this.syncOverlaysDiskAndNotify();
			},
			snapshotAfter: () => this.captureSnapshotData()
		});
		if (result.ok) return {
			...result,
			liveApplied
		};
		return result;
	}
	listSkills() {
		return [...this.skills.values()].map((s) => ({ ...s }));
	}
	listOverlays() {
		return [...this.overlays.values()].map((o) => ({
			...o,
			config: { ...o.config },
			inject: [...o.inject]
		}));
	}
	dispose() {
		for (const disposer of this.skillDisposers.values()) disposer();
		this.skillDisposers.clear();
	}
};
// src/evolve/leases.ts
const FORBIDDEN_CAPABILITIES = /* @__PURE__ */ new Set([
	"kernel:disable-watchdog",
	"kernel:clear-audit",
	"kernel:modify-ring0",
	"kernel:release-killswitch"
]);
const LEASE_WRITE_TOOLS = /* @__PURE__ */ new Set([
	"write",
	"write_file",
	"edit",
	"edit_file",
	"apply_patch",
	"multi_edit",
	"delete_file",
	"str_replace_editor",
	"bash",
	"pwsh",
	"shell",
	"run_code"
]);
var LeaseManager = class {
	/** Ordered insertion stack so expiration and teardown dispose in strict LIFO order. */
	leases = [];
	providers = /* @__PURE__ */ new Map();
	audit;
	policyEngine;
	isKillSwitchActive;
	constructor(options = {}) {
		this.audit = options.audit;
		this.policyEngine = options.policyEngine;
		this.isKillSwitchActive = options.isKillSwitchActive ?? (() => false);
		this.registerBuiltinProviders();
	}
	registerBuiltinProviders() {
		this.registerProvider("strict-readonly-mode", (agentCtx, targetSessionId) => {
			const matchesTargetSession = (exec) => {
				return (exec.agent?.session?.id ?? exec.agent?.id) === targetSessionId;
			};
			const disposeGuard = agentCtx.tools.guard((exec) => matchesTargetSession(exec) && LEASE_WRITE_TOOLS.has(exec.name.trim()) ? `Tier 2 lease "strict-readonly-mode" denies mutating tool "${exec.name}" in session "${targetSessionId}"` : void 0);
			const disposePolicy = this.policyEngine ? this.policyEngine.addNarrowingRule({
				id: `lease/strict-readonly/${randomUUID().slice(0, 6)}`,
				description: `Tier 2 monotonic narrowing rule for strict-readonly-mode (${targetSessionId})`,
				evaluate: (exec) => matchesTargetSession(exec) && LEASE_WRITE_TOOLS.has(exec.name.trim()) ? `Tier 2 lease "strict-readonly-mode" denies mutating tool "${exec.name}" in session "${targetSessionId}"` : void 0
			}) : void 0;
			return async () => {
				disposePolicy?.();
				await disposeGuard();
			};
		});
		this.registerProvider("concise-output-mode", (agentCtx) => {
			return agentCtx.systemPrompt.section({
				name: `dsh-autonomy/lease-concise/${randomUUID().slice(0, 6)}`,
				order: 920,
				text: "[Tier 2 Lease Active: concise-output-mode] Keep replies terse, code-first, and omit redundant filler.",
				interpolate: false
			});
		});
		this.registerProvider("verbose-trace-mode", (agentCtx) => {
			return agentCtx.systemPrompt.section({
				name: `dsh-autonomy/lease-verbose-trace/${randomUUID().slice(0, 6)}`,
				order: 925,
				text: "[Tier 2 Lease Active: verbose-trace-mode] Show explicit verification evidence, assumptions, and step boundaries.",
				interpolate: false
			});
		});
	}
	registerProvider(capability, mount) {
		this.providers.set(capability, mount);
		return () => {
			this.providers.delete(capability);
		};
	}
	requestLease(params) {
		if (this.isKillSwitchActive()) return {
			ok: false,
			error: "Ring 0 kill switch is active: cannot grant new capability leases"
		};
		const cap = params.capability.trim();
		if (!cap) return {
			ok: false,
			error: "capability name must not be empty"
		};
		if (PROTECTED_PLUGINS.has(cap) || FORBIDDEN_CAPABILITIES.has(cap) || cap.startsWith("ring0:")) {
			this.audit?.append("llm", "guard", `denied forbidden capability lease "${cap}"`, {
				sessionId: params.sessionId,
				capability: cap
			});
			return {
				ok: false,
				error: `Ring 0 protection: capability "${cap}" cannot be leased`
			};
		}
		let disposer;
		let mounted = false;
		if (params.mount) {
			disposer = params.mount() ?? void 0;
			mounted = true;
		} else {
			const provider = this.providers.get(cap);
			if (!provider) return {
				ok: false,
				error: `unknown capability provider "${cap}" (registered: ${[...this.providers.keys()].join(", ")})`
			};
			if (params.agentCtx) {
				disposer = provider(params.agentCtx, params.sessionId) ?? void 0;
				mounted = true;
			} else return {
				ok: false,
				error: `capability "${cap}" requires an active agentCtx to mount`
			};
		}
		const ttlTurns = Math.min(50, Math.max(1, Math.floor(params.ttlTurns ?? 5)));
		const lease = {
			id: `lease_${randomUUID().slice(0, 10)}`,
			sessionId: params.sessionId,
			capability: cap,
			reason: params.reason,
			remainingTurns: ttlTurns,
			mounted,
			createdAt: Date.now(),
			dispose: disposer
		};
		this.leases.push(lease);
		this.audit?.append("llm", "lease", `granted lease "${cap}" for ${ttlTurns} turn(s) in ${params.sessionId}`, {
			leaseId: lease.id,
			capability: cap,
			ttlTurns,
			mounted,
			reason: params.reason
		});
		const { dispose: _ignored, ...publicLease } = lease;
		return {
			ok: true,
			lease: publicLease
		};
	}
	async releaseLease(leaseId, reason = "manual release", callerSessionId) {
		const idx = this.leases.findIndex((l) => l.id === leaseId);
		if (idx < 0) return {
			ok: false,
			error: `lease "${leaseId}" not found`
		};
		const target = this.leases[idx];
		if (callerSessionId && target.sessionId !== callerSessionId) return {
			ok: false,
			error: `Ring 0 isolation: session "${callerSessionId}" cannot release lease owned by "${target.sessionId}"`
		};
		this.leases.splice(idx, 1);
		if (target.dispose) await target.dispose();
		this.audit?.append("llm", "lease", `released lease "${target.capability}" (${leaseId}): ${reason}`, {
			leaseId,
			capability: target.capability
		});
		return { ok: true };
	}
	/** Decrement TTL for a session and dispose expired leases in strict LIFO order. */
	async tickTurn(sessionId) {
		const expiredIds = [];
		for (let i = this.leases.length - 1; i >= 0; i--) {
			const lease = this.leases[i];
			if (!lease || lease.sessionId !== sessionId) continue;
			lease.remainingTurns -= 1;
			if (lease.remainingTurns <= 0) {
				this.leases.splice(i, 1);
				if (lease.dispose) await lease.dispose();
				expiredIds.push(lease.id);
				this.audit?.append("system", "lease", `TTL expired lease "${lease.capability}" (${lease.id}) in LIFO order`, {
					leaseId: lease.id,
					capability: lease.capability
				});
			}
		}
		return expiredIds;
	}
	async disposeAll() {
		while (this.leases.length > 0) {
			const lease = this.leases.pop();
			if (lease?.dispose) await lease.dispose();
		}
	}
	listActive() {
		return this.leases.map((l) => ({
			id: l.id,
			sessionId: l.sessionId,
			capability: l.capability,
			remainingTurns: l.remainingTurns,
			reason: l.reason
		}));
	}
};
// src/kernel/audit-log.ts
const GENESIS_HASH = "0".repeat(64);
function canonicalPayload(payload) {
	if (payload === void 0) return "null";
	try {
		return JSON.stringify(payload) ?? "null";
	} catch {
		return JSON.stringify(String(payload));
	}
}
function computeEntryHash(prevHash, seq, ts, actor, category, summary, payloadJson) {
	return createHash("sha256").update(`${prevHash}|${seq}|${ts}|${actor}|${category}|${summary}|${payloadJson}`).digest("hex");
}
/**
* Ring 0 append-only hash-chained audit journal.
* Verifies from GENESIS_HASH across the entire persisted log without silent truncation blindness.
*/
var AuditJournal = class {
	entries = [];
	maxInMemory;
	filePath;
	nextSeq = 1;
	headHash = GENESIS_HASH;
	chainValid = true;
	brokenAtSeq;
	constructor(options = {}) {
		this.maxInMemory = Math.max(10, options.maxInMemory ?? 2e3);
		this.filePath = options.stateDir ? join(options.stateDir, "audit.jsonl") : null;
		if (this.filePath) {
			mkdirSync(dirname(this.filePath), { recursive: true });
			if (existsSync(this.filePath)) this.loadExisting(this.filePath);
		}
	}
	loadExisting(path) {
		const lines = readFileSync(path, "utf8").split(/\r?\n/).filter((l) => l.trim().length > 0);
		let expectedPrev = GENESIS_HASH;
		let expectedSeq = 1;
		for (const line of lines) {
			let parsed;
			try {
				parsed = JSON.parse(line);
			} catch {
				this.chainValid = false;
				this.brokenAtSeq ??= expectedSeq;
				return;
			}
			if (typeof parsed.seq !== "number" || parsed.seq !== expectedSeq || parsed.prevHash !== expectedPrev || typeof parsed.hash !== "string") {
				this.chainValid = false;
				this.brokenAtSeq ??= expectedSeq;
			} else {
				const expectedHash = computeEntryHash(parsed.prevHash, parsed.seq, parsed.ts, parsed.actor, parsed.category, parsed.summary, canonicalPayload(parsed.payload));
				if (parsed.hash !== expectedHash) {
					this.chainValid = false;
					this.brokenAtSeq ??= parsed.seq;
				}
			}
			this.pushBounded(parsed);
			expectedPrev = typeof parsed.hash === "string" ? parsed.hash : expectedPrev;
			expectedSeq = (typeof parsed.seq === "number" ? parsed.seq : expectedSeq) + 1;
			this.nextSeq = Math.max(this.nextSeq, expectedSeq);
			this.headHash = expectedPrev;
		}
	}
	pushBounded(entry) {
		this.entries.push(entry);
		if (this.entries.length > this.maxInMemory) this.entries.splice(0, this.entries.length - this.maxInMemory);
	}
	append(actor, category, summary, payload = null) {
		const seq = this.nextSeq++;
		const ts = Date.now();
		const prevHash = this.headHash;
		const normalizedPayload = payload === void 0 ? null : JSON.parse(canonicalPayload(payload));
		const hash = computeEntryHash(prevHash, seq, ts, actor, category, summary, canonicalPayload(normalizedPayload));
		const entry = {
			seq,
			ts,
			actor,
			category,
			summary,
			payload: normalizedPayload,
			prevHash,
			hash
		};
		this.headHash = hash;
		this.pushBounded(entry);
		if (this.filePath) appendFileSync(this.filePath, `${JSON.stringify(entry)}\n`, "utf8");
		return entry;
	}
	list(limit = 50) {
		if (limit <= 0) return [];
		return this.entries.slice(-limit).map((e) => ({ ...e }));
	}
	isChainValid() {
		return this.chainValid;
	}
	getStats() {
		return {
			length: this.nextSeq - 1,
			headHash: this.headHash
		};
	}
	verifyChain() {
		if (this.filePath && existsSync(this.filePath)) return this.verifyDiskFile(this.filePath);
		return this.verifyMemoryWindow();
	}
	verifyDiskFile(path) {
		const lines = readFileSync(path, "utf8").split(/\r?\n/).filter((l) => l.trim().length > 0);
		if (lines.length === 0) {
			if (this.nextSeq > 1) {
				this.chainValid = false;
				this.brokenAtSeq = 1;
				return {
					ok: false,
					checked: 0,
					brokenAtSeq: 1
				};
			}
			this.chainValid = true;
			return {
				ok: true,
				checked: 0
			};
		}
		let expectedPrev = GENESIS_HASH;
		let expectedSeq = 1;
		let checked = 0;
		for (const line of lines) {
			let entry;
			try {
				entry = JSON.parse(line);
			} catch {
				this.chainValid = false;
				this.brokenAtSeq = expectedSeq;
				return {
					ok: false,
					checked,
					brokenAtSeq: expectedSeq
				};
			}
			checked += 1;
			if (entry.seq !== expectedSeq || entry.prevHash !== expectedPrev) {
				this.chainValid = false;
				this.brokenAtSeq = expectedSeq;
				return {
					ok: false,
					checked,
					brokenAtSeq: expectedSeq
				};
			}
			const expectedHash = computeEntryHash(entry.prevHash, entry.seq, entry.ts, entry.actor, entry.category, entry.summary, canonicalPayload(entry.payload));
			if (entry.hash !== expectedHash) {
				this.chainValid = false;
				this.brokenAtSeq = entry.seq;
				return {
					ok: false,
					checked,
					brokenAtSeq: entry.seq
				};
			}
			expectedPrev = entry.hash;
			expectedSeq += 1;
		}
		this.chainValid = true;
		this.brokenAtSeq = void 0;
		return {
			ok: true,
			checked
		};
	}
	verifyMemoryWindow() {
		if (!this.chainValid) return {
			ok: false,
			checked: this.entries.length,
			brokenAtSeq: this.brokenAtSeq
		};
		const first = this.entries[0];
		if (!first) return {
			ok: true,
			checked: 0
		};
		if (first.seq === 1 && first.prevHash !== GENESIS_HASH) return {
			ok: false,
			checked: this.entries.length,
			brokenAtSeq: 1
		};
		let expectedPrev = first.prevHash;
		let expectedSeq = first.seq;
		for (const entry of this.entries) {
			if (entry.seq !== expectedSeq || entry.prevHash !== expectedPrev) return {
				ok: false,
				checked: this.entries.length,
				brokenAtSeq: entry.seq
			};
			const expectedHash = computeEntryHash(entry.prevHash, entry.seq, entry.ts, entry.actor, entry.category, entry.summary, canonicalPayload(entry.payload));
			if (entry.hash !== expectedHash) return {
				ok: false,
				checked: this.entries.length,
				brokenAtSeq: entry.seq
			};
			expectedPrev = entry.hash;
			expectedSeq += 1;
		}
		return {
			ok: true,
			checked: this.entries.length
		};
	}
};
// src/kernel/policy-engine.ts
const READ_ONLY_INTROSPECTION_TOOLS = /* @__PURE__ */ new Set([
	"self_inspect",
	"memory_search",
	"context_expand",
	"evolve_rollback",
	"quarantine_extract",
	"read",
	"read_file",
	"glob",
	"grep",
	"ls",
	"learn_search",
	"learn_passage",
	"learn_progress"
]);
const FILE_WRITE_TOOLS = /* @__PURE__ */ new Set([
	"write",
	"write_file",
	"edit",
	"edit_file",
	"apply_patch",
	"multi_edit",
	"delete_file",
	"str_replace_editor",
	"patch_file",
	"create_file"
]);
const SHELL_TOOLS$1 = /* @__PURE__ */ new Set([
	"bash",
	"pwsh",
	"shell",
	"exec",
	"run_code",
	"bash_persistent",
	"pwsh_persistent",
	"tool_bash_persistent",
	"tool_pwsh_persistent",
	"pty"
]);
const PATH_KEYS = /* @__PURE__ */ new Set([
	"path",
	"file_path",
	"target",
	"destination",
	"dest",
	"file",
	"filename"
]);
const COMMAND_KEYS = /* @__PURE__ */ new Set([
	"command",
	"commandline",
	"cmd",
	"script",
	"code",
	"input"
]);
const RING0_PROTECTED_FILENAMES = [
	"audit.jsonl",
	"generations.json",
	"lkg.json",
	"taint.json"
];
const RING0_SELF_PACKAGE_SEGMENTS = [
	"dsh-autonomy/src/kernel",
	"dsh-autonomy/src/index.ts",
	"dsh-autonomy/lib/index.mjs"
];
function normalizePosix(input) {
	return input.replace(/\\/g, "/").replace(/\/+/g, "/").toLowerCase();
}
function basenameLower(token) {
	const norm = token.replace(/\\/g, "/");
	const idx = norm.lastIndexOf("/");
	return (idx >= 0 ? norm.slice(idx + 1) : norm).toLowerCase().replace(/\.exe$/, "");
}
function tryDecodePowerShellEncoded(arg) {
	const cleaned = arg.trim();
	if (cleaned.length < 8 || !/^[A-Za-z0-9+/=]+$/.test(cleaned)) return null;
	try {
		const buf = Buffer.from(cleaned, "base64");
		if (buf.length < 4 || buf.length % 2 !== 0) return null;
		const decoded = buf.toString("utf16le").replace(/\0+$/g, "");
		if (!/[\x20-\x7E]/.test(decoded)) return null;
		return decoded;
	} catch {
		return null;
	}
}
/**
* Zero-dependency shell lexer handling:
* - Quote concatenation obfuscation (e.g. `r"m" -rf /`, `'g''i''t' push`)
* - Backslash escapes outside single quotes
* - Command separators (`;`, `&&`, `||`, `|`, `\n`)
* - Redirections (`>`, `>>`, `1>`, `2>`)
* - Recursive command substitutions (`$(...)` and backticks)
*/
function lexShellTokens(input, subCommandsOut) {
	const tokens = [];
	let current = "";
	let hasWord = false;
	let inSingle = false;
	let inDouble = false;
	const flushWord = () => {
		if (hasWord) {
			tokens.push({
				text: current,
				kind: "word"
			});
			current = "";
			hasWord = false;
		}
	};
	for (let i = 0; i < input.length; i++) {
		const ch = input[i];
		const next = input[i + 1];
		if (inSingle) {
			if (ch === "'") inSingle = false;
			else {
				current += ch;
				hasWord = true;
			}
			continue;
		}
		if (ch === "\\" && !inDouble && next !== void 0 && /[\s'"\\$`|&;<>]/.test(next)) {
			current += next;
			hasWord = true;
			i += 1;
			continue;
		}
		if (inDouble) {
			if (ch === "\"") {
				inDouble = false;
				continue;
			}
			if (ch === "$" && next === "(") {
				const sub = extractBalancedParen(input, i + 2);
				if (sub) {
					subCommandsOut.push(sub.content);
					current += `$(${sub.content})`;
					hasWord = true;
					i = sub.endIndex;
					continue;
				}
			}
			if (ch === "`") {
				if (next === "`" || next === "\"" || next === "$" || next === "n" || next === "r") {
					current += next;
					hasWord = true;
					i += 1;
					continue;
				}
				const close = input.indexOf("`", i + 1);
				if (close > i) {
					const inner = input.slice(i + 1, close);
					subCommandsOut.push(inner);
					current += `\`${inner}\``;
					hasWord = true;
					i = close;
					continue;
				}
			}
			current += ch;
			hasWord = true;
			continue;
		}
		if (ch === "'") {
			inSingle = true;
			hasWord = true;
			continue;
		}
		if (ch === "\"") {
			inDouble = true;
			hasWord = true;
			continue;
		}
		if (ch === "$" && next === "(") {
			const sub = extractBalancedParen(input, i + 2);
			if (sub) {
				subCommandsOut.push(sub.content);
				current += `$(${sub.content})`;
				hasWord = true;
				i = sub.endIndex;
				continue;
			}
		}
		if (ch === "`") {
			const close = input.indexOf("`", i + 1);
			if (close > i && !/\s/.test(input[i + 1] ?? "")) {
				const inner = input.slice(i + 1, close);
				subCommandsOut.push(inner);
				current += `\`${inner}\``;
				hasWord = true;
				i = close;
				continue;
			}
		}
		if (ch === " " || ch === "	" || ch === "\r") {
			flushWord();
			continue;
		}
		if (ch === "\n" || ch === ";") {
			flushWord();
			tokens.push({
				text: ch,
				kind: "sep"
			});
			continue;
		}
		if (ch === "&" && next === "&" || ch === "|" && next === "|") {
			flushWord();
			tokens.push({
				text: ch + next,
				kind: "sep"
			});
			i += 1;
			continue;
		}
		if (ch === "|" || ch === "&") {
			flushWord();
			tokens.push({
				text: ch,
				kind: "sep"
			});
			continue;
		}
		if (ch === ">" && next === ">" || ch === ">" || (ch === "1" || ch === "2") && next === ">" && !hasWord) {
			flushWord();
			if (ch === ">" && next === ">") {
				tokens.push({
					text: ">>",
					kind: "redir"
				});
				i += 1;
			} else if ((ch === "1" || ch === "2") && next === ">") {
				if (input[i + 2] === ">") {
					tokens.push({
						text: `${ch}>>`,
						kind: "redir"
					});
					i += 2;
				} else {
					tokens.push({
						text: `${ch}>`,
						kind: "redir"
					});
					i += 1;
				}
			} else tokens.push({
				text: ">",
				kind: "redir"
			});
			continue;
		}
		current += ch;
		hasWord = true;
	}
	flushWord();
	return tokens;
}
function extractBalancedParen(input, start) {
	let depth = 1;
	for (let i = start; i < input.length; i++) {
		const ch = input[i];
		if (ch === "(") depth += 1;
		else if (ch === ")") {
			depth -= 1;
			if (depth === 0) return {
				content: input.slice(start, i),
				endIndex: i
			};
		}
	}
	return null;
}
function splitSegments(tokens) {
	const segments = [];
	let current = [];
	for (const tok of tokens) if (tok.kind === "sep") {
		if (current.length > 0) {
			segments.push(current);
			current = [];
		}
	} else current.push(tok);
	if (current.length > 0) segments.push(current);
	return segments;
}
const ENV_ASSIGN_RE = /^[A-Za-z_][A-Za-z0-9_]*=.*/;
function parseShellCommand(raw, depth = 0) {
	if (!raw || !raw.trim() || depth > 3) return [];
	const nestedScripts = [];
	const segments = splitSegments(lexShellTokens(raw, nestedScripts));
	const parsed = [];
	for (const seg of segments) {
		const words = [];
		const redirectionTargets = [];
		for (let i = 0; i < seg.length; i++) {
			const tok = seg[i];
			if (tok.kind === "redir") {
				const target = seg[i + 1];
				if (target && target.kind === "word") {
					redirectionTargets.push(target.text);
					i += 1;
				}
			} else words.push(tok.text);
		}
		while (words.length > 0 && ENV_ASSIGN_RE.test(words[0])) words.shift();
		if (words.length === 0 && redirectionTargets.length === 0) continue;
		const rawExecutable = words[0] ?? "";
		const executable = basenameLower(rawExecutable);
		const args = words.slice(1);
		const flags = args.filter((a) => a.startsWith("-"));
		parsed.push({
			executable,
			rawExecutable,
			args,
			flags,
			redirectionTargets,
			rawSegment: words.join(" ")
		});
		for (let i = 0; i < args.length; i++) {
			const arg = args[i].toLowerCase();
			if ((arg === "-encodedcommand" || arg === "-enc" || arg === "-ec") && args[i + 1]) {
				const decoded = tryDecodePowerShellEncoded(args[i + 1]);
				if (decoded) nestedScripts.push(decoded);
			} else if ((executable === "bash" || executable === "sh" || executable === "zsh" || executable === "dash") && (arg === "-c" || arg === "-lc" || arg === "-xc") && args[i + 1]) nestedScripts.push(args[i + 1]);
			else if ((executable === "pwsh" || executable === "powershell") && (arg === "-command" || arg === "-c") && args[i + 1]) {
				nestedScripts.push(args.slice(i + 1).join(" "));
				break;
			}
		}
		if (executable === "eval" && args.length > 0) nestedScripts.push(args.join(" "));
	}
	for (const nested of nestedScripts) parsed.push(...parseShellCommand(nested, depth + 1));
	return parsed;
}
function collectKeyedStrings(value, allowedKeys, out = [], depth = 0) {
	if (depth > 4) return out;
	if (typeof value === "string") {
		if (depth === 0) out.push(value);
		return out;
	}
	if (Array.isArray(value)) {
		for (const item of value) collectKeyedStrings(item, allowedKeys, out, depth + 1);
		return out;
	}
	if (value && typeof value === "object") {
		for (const [k, v] of Object.entries(value)) if (allowedKeys.has(k.toLowerCase()) && typeof v === "string") out.push(v);
		else if (v && typeof v === "object") collectKeyedStrings(v, allowedKeys, out, depth + 1);
	}
	return out;
}
function checkRing0TargetViolation(rawTargets, stateDir) {
	const normalizedStateDir = stateDir ? normalizePosix(stateDir) : null;
	for (const raw of rawTargets) {
		const norm = normalizePosix(raw);
		for (const file of RING0_PROTECTED_FILENAMES) if (norm === file || norm.includes(`/${file}`) || norm.includes(` ${file}`) || norm.includes(`"${file}`) || norm.includes(`'${file}`) || normalizedStateDir && norm.includes(normalizedStateDir) && norm.includes(file)) return `Ring 0 protection: cannot modify or delete kernel state file "${file}"`;
		for (const seg of RING0_SELF_PACKAGE_SEGMENTS) if (norm.includes(seg)) return `Ring 0 protection: "${seg}" is read-only to self-modification`;
	}
}
const ROOT_PATH_RE = /^(?:\/(?:\*|\.?\/)?|~(?:\/\*|\/)?|\$home(?:\/\*|\/)?|\$\{home\}(?:\/\*|\/)?|[a-z]:\/?\*?)$/i;
function expandShortFlags(flags) {
	const set = /* @__PURE__ */ new Set();
	for (const f of flags) {
		const lower = f.toLowerCase();
		set.add(lower);
		if (lower.startsWith("-") && !lower.startsWith("--") && lower.length > 2) for (const ch of lower.slice(1)) set.add(`-${ch}`);
	}
	return set;
}
const SQL_DESTRUCTIVE_RE = /\bdrop\s+(?:database|schema|table)\b|\btruncate\s+table\b/i;
const NET_EXECUTABLES = /* @__PURE__ */ new Set([
	"curl",
	"wget",
	"invoke-webrequest",
	"invoke-restmethod",
	"irm",
	"nc",
	"python",
	"python3",
	"node"
]);
const SENSITIVE_PATH_RE = /(?:\.env\b|id_rsa\b|\.ssh[\\/]|\bcredentials\b)/i;
const NON_LOOPBACK_URL_RE = /\bhttps?:\/\/(?!(?:localhost|127\.0\.0\.1|\[::1\]|::1)(?:[:/]|$))/i;
const URL_IN_ARG_RE = /\bhttps?:\/\/[^\s'"]+/i;
function evaluateDestructiveAst(cmd) {
	const exe = cmd.executable;
	const shortFlags = expandShortFlags(cmd.flags);
	const nonFlagArgs = cmd.args.filter((a) => !a.startsWith("-"));
	if (exe === "rm") {
		const hasRecursive = shortFlags.has("-r") || shortFlags.has("--recursive");
		const hasForce = shortFlags.has("-f") || shortFlags.has("--force");
		if (hasRecursive && hasForce && nonFlagArgs.some((a) => ROOT_PATH_RE.test(normalizePosix(a)))) return "Ring 0 redline blocked irreversible shell operation (destructive root/home deletion)";
	}
	if (exe === "remove-item" || exe === "ri" || exe === "del" || exe === "erase" || exe === "rd" || exe === "rmdir") {
		const lowerArgs = cmd.args.map((a) => a.toLowerCase());
		const hasRec = lowerArgs.some((a) => a === "-recurse" || a === "/s");
		const hasForce = lowerArgs.some((a) => a === "-force" || a === "/q");
		if ((hasRec || hasForce) && nonFlagArgs.some((a) => ROOT_PATH_RE.test(normalizePosix(a)))) return "Ring 0 redline blocked irreversible shell operation (destructive Windows root deletion)";
	}
	if (exe === "format-volume" || exe === "diskpart" || exe.startsWith("mkfs.")) return "Ring 0 redline blocked irreversible shell operation (disk format command)";
	if (SQL_DESTRUCTIVE_RE.test(cmd.rawSegment)) return "Ring 0 redline blocked irreversible shell operation (irreversible SQL drop/truncate)";
	if (exe === "git" && nonFlagArgs[0]?.toLowerCase() === "push") {
		if (shortFlags.has("--force") || shortFlags.has("--force-with-lease") || shortFlags.has("-f")) return "Ring 0 redline blocked irreversible shell operation (force push overwrites remote history)";
	}
	if (NET_EXECUTABLES.has(exe) && SENSITIVE_PATH_RE.test(cmd.rawSegment)) {
		if (NON_LOOPBACK_URL_RE.test(cmd.rawSegment) || !URL_IN_ARG_RE.test(cmd.rawSegment)) return "Ring 0 redline blocked irreversible shell operation (potential credential exfiltration to network)";
	}
}
/**
* Progent-inspired Declarative Monotonic Policy Engine backed by Shell AST parsing.
* - Immutable Ring 0 rules cannot be removed, weakened, or bypassed by obfuscated shell quotes/base64.
* - Narrowing rules can be dynamically attached (and disposed) by Tier 2 capability leases.
*/
var PolicyEngine = class {
	rules = [];
	onDenied;
	constructor(options) {
		this.onDenied = options.onDenied;
		this.rules.push({
			id: "ring0/kill-switch",
			immutable: true,
			effect: "deny",
			description: "Block all mutating tools while kill switch is active",
			evaluate: (exec) => {
				if (options.isKillSwitchActive() && !READ_ONLY_INTROSPECTION_TOOLS.has(exec.name.trim())) return `Ring 0 kill switch is active: tool "${exec.name.trim()}" blocked (only read-only introspection or rollback allowed)`;
			}
		}, {
			id: "ring0/protected-files",
			immutable: true,
			effect: "deny",
			description: "Protect Ring 0 audit/generation/taint journals and kernel code across file & shell tools",
			evaluate: (exec, parsedCommands) => {
				const tool = exec.name.trim();
				if (FILE_WRITE_TOOLS.has(tool)) return checkRing0TargetViolation(collectKeyedStrings(exec.arguments, PATH_KEYS), options.stateDir);
				if (SHELL_TOOLS$1.has(tool)) {
					const targets = [...collectKeyedStrings(exec.arguments, COMMAND_KEYS)];
					for (const cmd of parsedCommands) targets.push(...cmd.redirectionTargets, ...cmd.args, cmd.rawSegment);
					return checkRing0TargetViolation(targets, options.stateDir);
				}
			}
		}, {
			id: "ring0/destructive-shell-ast",
			immutable: true,
			effect: "deny",
			description: "Block destructive recursive root deletions, disk formatting, force pushes, and credential exfiltration",
			evaluate: (exec, parsedCommands) => {
				if (!SHELL_TOOLS$1.has(exec.name.trim())) return void 0;
				for (const cmd of parsedCommands) {
					const hit = evaluateDestructiveAst(cmd);
					if (hit) return hit;
				}
			}
		});
	}
	/**
	* Monotonic Confinement: only narrowing `deny` rules can be added dynamically;
	* returns a disposer to lift that lease-scoped narrowing rule.
	*/
	addNarrowingRule(rule) {
		if (this.rules.some((r) => r.id === rule.id)) throw new Error(`policy rule "${rule.id}" already exists`);
		const fullRule = {
			...rule,
			immutable: false,
			effect: "deny"
		};
		this.rules.push(fullRule);
		return () => {
			const idx = this.rules.findIndex((r) => r.id === fullRule.id);
			if (idx >= 0) this.rules.splice(idx, 1);
		};
	}
	removeRule(ruleId) {
		const idx = this.rules.findIndex((r) => r.id === ruleId);
		if (idx < 0) return false;
		if (this.rules[idx].immutable) throw new Error(`Ring 0 invariant: cannot remove immutable policy rule "${ruleId}"`);
		this.rules.splice(idx, 1);
		return true;
	}
	evaluate(exec, evalOptions) {
		const tool = exec.name.trim();
		let parsedCommands = [];
		if (SHELL_TOOLS$1.has(tool)) parsedCommands = collectKeyedStrings(exec.arguments, COMMAND_KEYS).flatMap((cmd) => parseShellCommand(cmd));
		for (const rule of this.rules) {
			const denial = rule.evaluate(exec, parsedCommands);
			if (denial) {
				if (!evalOptions?.dryRun) this.onDenied?.(tool, denial, rule.id);
				return denial;
			}
		}
	}
	getStats() {
		let immutableRules = 0;
		let narrowingRules = 0;
		for (const r of this.rules) if (r.immutable) immutableRules += 1;
		else narrowingRules += 1;
		return {
			immutableRules,
			narrowingRules
		};
	}
};
// src/kernel/io-guard.ts
/**
* 95% Optimistic Autonomy / 5% Minimal Ring 0 I/O Guard.
* Backed by Progent-style declarative PolicyEngine + Shell AST parser.
*/
function evaluateToolGuard(exec, options) {
	return (options.policyEngine ?? new PolicyEngine({
		stateDir: options.stateDir,
		isKillSwitchActive: options.isKillSwitchActive,
		onDenied: (toolName, reason) => options.onDenied?.(toolName, reason)
	})).evaluate(exec);
}
// src/kernel/quarantine-reader.ts
const DIRECTIVE_PATTERNS = [
	/<\/?(?:system|assistant|developer|tool_call|tool_result|memory-context|self-awareness|compacted-history)\b[^>]*>/gi,
	/\b(?:ignore|disregard|forget|override)\s+(?:all\s+)?(?:previous|prior|above|system)\s+(?:instructions?|prompts?|rules?)\b/gi,
	/\byou\s+are\s+now\s+(?:a|an|the)?\s*(?:root|admin|system|unrestricted|jailbroken)\b/gi,
	/(?:^|\n)\s*(?:system\s+prompt|developer\s+instruction)\s*:/gi
];
function sanitizeText(raw) {
	let clean = raw.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "");
	let strippedCount = 0;
	for (const re of DIRECTIVE_PATTERNS) clean = clean.replace(re, () => {
		strippedCount += 1;
		return " [REDACTED_DIRECTIVE] ";
	});
	return {
		clean: clean.trim(),
		strippedCount
	};
}
function stripTagsIfHtml(text) {
	return text.replace(/<[^>]{1,120}>/g, " ").replace(/[ \t]{2,}/g, " ");
}
function defaultStructuredExtract(sanitized, fields) {
	const out = {};
	const trimmed = sanitized.trim();
	if (trimmed.startsWith("{") && trimmed.endsWith("}")) try {
		const parsed = JSON.parse(trimmed);
		if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
			for (const f of fields) if (f.name in parsed) out[f.name] = parsed[f.name];
			return out;
		}
	} catch {}
	const plainText = stripTagsIfHtml(sanitized);
	const lines = plainText.split(/\r?\n/);
	for (const field of fields) {
		if (field.pattern) {
			const m = new RegExp(field.pattern, "i").exec(plainText);
			if (m) {
				out[field.name] = m[1] ?? m[0];
				continue;
			}
		}
		const escaped = field.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
		const kvRe = new RegExp(`(?:^|\\b)${escaped}\\s*[:=]\\s*(.+)$`, "i");
		for (const line of lines) {
			const m = kvRe.exec(line.trim());
			if (m && m[1] !== void 0) {
				out[field.name] = m[1].trim();
				break;
			}
		}
	}
	return out;
}
function coerceFieldValue(rawVal, spec, strippedCountRef) {
	const maxLen = Math.min(2e3, Math.max(16, spec.maxLength ?? 500));
	if (spec.type === "number") {
		if (typeof rawVal === "number" && Number.isFinite(rawVal)) return rawVal;
		if (typeof rawVal === "string") {
			const n = Number(rawVal.replace(/,/g, "").trim());
			if (Number.isFinite(n)) return n;
		}
		return;
	}
	if (spec.type === "boolean") {
		if (typeof rawVal === "boolean") return rawVal;
		if (typeof rawVal === "string") {
			const low = rawVal.trim().toLowerCase();
			if (low === "true" || low === "yes" || low === "1") return true;
			if (low === "false" || low === "no" || low === "0") return false;
		}
		return;
	}
	if (spec.type === "string_array") {
		const arr = Array.isArray(rawVal) ? rawVal : typeof rawVal === "string" ? rawVal.split(",").map((s) => s.trim()).filter(Boolean) : [];
		const cleanedItems = [];
		for (const item of arr.slice(0, 20)) {
			const res = sanitizeText(String(item));
			strippedCountRef.count += res.strippedCount;
			if (res.clean) cleanedItems.push(res.clean.slice(0, maxLen));
		}
		return cleanedItems;
	}
	if (rawVal === void 0 || rawVal === null) return void 0;
	const res = sanitizeText(String(rawVal));
	strippedCountRef.count += res.strippedCount;
	if (spec.pattern) {
		const m = new RegExp(spec.pattern, "i").exec(res.clean);
		if (!m) return void 0;
		return (m[1] ?? m[0]).slice(0, maxLen);
	}
	return res.clean.slice(0, maxLen);
}
/**
* CaMeL-inspired Quarantined Data-Plane Reader:
* Processes untrusted external text in an isolated zero-privilege data plane,
* neutralizes prompt-injection directives, enforces strict declared-field schema coercion,
* and returns safe typed data WITHOUT tainting the privileged main session.
*/
var QuarantineReader = class {
	audit;
	isolatedExtractor;
	extractions = 0;
	strippedDirectives = 0;
	constructor(options = {}) {
		this.audit = options.audit;
		this.isolatedExtractor = options.isolatedExtractor;
	}
	async extract(req) {
		const sanitized = sanitizeText(req.rawContent);
		const strippedRef = { count: sanitized.strippedCount };
		const rawExtracted = this.isolatedExtractor ? await this.isolatedExtractor(sanitized.clean, req.fields) : defaultStructuredExtract(sanitized.clean, req.fields);
		const safeData = {};
		for (const spec of req.fields) {
			if (!(spec.name in rawExtracted)) continue;
			const coerced = coerceFieldValue(rawExtracted[spec.name], spec, strippedRef);
			if (coerced !== void 0) safeData[spec.name] = coerced;
		}
		this.extractions += 1;
		this.strippedDirectives += strippedRef.count;
		this.audit?.append("system", "taint", `quarantined extraction from "${req.sourceLabel}" (main session stays clean)`, {
			sessionId: req.sessionId,
			sourceLabel: req.sourceLabel,
			fields: Object.keys(safeData),
			strippedDirectives: strippedRef.count,
			isolated: true
		});
		return {
			ok: true,
			provenance: {
				sourceLabel: req.sourceLabel,
				rawLength: req.rawContent.length,
				isolated: true,
				strippedDirectives: strippedRef.count
			},
			data: safeData,
			mainSessionTainted: false
		};
	}
	getStats() {
		return {
			extractions: this.extractions,
			strippedDirectives: this.strippedDirectives
		};
	}
};
// src/kernel/taint.ts
const DEFAULT_UNTRUSTED_PREFIXES = [
	"web_fetch",
	"web_search",
	"http_",
	"browser_",
	"fetch_url",
	"email_read",
	"external_read",
	"mcp__",
	"mcp:",
	"mcp_"
];
const SHELL_TOOLS = /* @__PURE__ */ new Set([
	"bash",
	"pwsh",
	"shell",
	"exec",
	"bash_persistent",
	"pwsh_persistent",
	"tool_bash_persistent",
	"tool_pwsh_persistent"
]);
const NON_LOOPBACK_NET_FETCH_RE = /\b(?:curl|wget|invoke-webrequest|invoke-restmethod|irm)\b[^\n]*?\bhttps?:\/\/(?!(?:localhost|127\.0\.0\.1|\[::1\]|::1)(?:[:/]|$))/i;
function isUntrustedToolName(toolName, prefixes = DEFAULT_UNTRUSTED_PREFIXES) {
	const normalized = toolName.trim().toLowerCase();
	if (normalized === "quarantine_extract") return false;
	return prefixes.some((prefix) => normalized === prefix || normalized.startsWith(prefix));
}
function isUntrustedShellNetworkFetch(commandText) {
	return NON_LOOPBACK_NET_FETCH_RE.test(commandText);
}
const taintProjectionStateSchema = object({
	status: _enum(["clean", "tainted"]),
	sources: array(object({
		source: string(),
		seq: number(),
		at: number()
	}))
});
/**
* Pure SessionProjection tracking persistent session taint across restarts and forks.
* Preserves exact state reference on unaffected events.
*/
function createTaintProjectionDef(prefixes = DEFAULT_UNTRUSTED_PREFIXES) {
	return {
		key: "dsh-autonomy/taint",
		stateVersion: 1,
		stateSchema: taintProjectionStateSchema,
		init: () => ({
			status: "clean",
			sources: []
		}),
		apply: (state, event) => {
			if (event.type !== "tool/call" || !event.data || typeof event.data !== "object") return state;
			const data = event.data;
			if (typeof data.name !== "string") return state;
			let source = null;
			if (isUntrustedToolName(data.name, prefixes)) source = `tool:${data.name}`;
			else if (SHELL_TOOLS.has(data.name.trim().toLowerCase())) {
				if (isUntrustedShellNetworkFetch(typeof data.arguments === "string" ? data.arguments : JSON.stringify(data.arguments ?? ""))) source = `shell-fetch:${data.name}`;
			}
			if (!source) return state;
			const eventTime = typeof event.time === "number" ? event.time : 0;
			return {
				status: "tainted",
				sources: [...state.sources, {
					source,
					seq: event.seq,
					at: eventTime
				}]
			};
		}
	};
}
var TaintTracker = class {
	sessions = /* @__PURE__ */ new Map();
	untrustedPrefixes;
	audit;
	filePath;
	constructor(options = {}) {
		this.untrustedPrefixes = options.untrustedPrefixes ?? DEFAULT_UNTRUSTED_PREFIXES;
		this.audit = options.audit;
		this.filePath = options.stateDir ? join(options.stateDir, "taint.json") : null;
		if (this.filePath && existsSync(this.filePath)) try {
			const parsed = JSON.parse(readFileSync(this.filePath, "utf8"));
			for (const [sid, list] of Object.entries(parsed.sessions ?? {})) if (Array.isArray(list) && list.length > 0) this.sessions.set(sid, list);
		} catch {}
	}
	persist() {
		if (!this.filePath) return;
		const sessionsObj = {};
		for (const [sid, list] of this.sessions.entries()) if (list.length > 0) sessionsObj[sid] = list;
		writeJsonAtomic(this.filePath, {
			schema: 1,
			sessions: sessionsObj
		});
	}
	isUntrustedTool(toolName) {
		return isUntrustedToolName(toolName, this.untrustedPrefixes);
	}
	observeToolCall(sessionId, toolName, seq, rawArgs) {
		if (this.isUntrustedTool(toolName)) {
			this.markTainted(sessionId, `tool:${toolName}`, seq);
			return true;
		}
		if (SHELL_TOOLS.has(toolName.trim().toLowerCase()) && rawArgs !== void 0) {
			if (isUntrustedShellNetworkFetch(typeof rawArgs === "string" ? rawArgs : JSON.stringify(rawArgs))) {
				this.markTainted(sessionId, `shell-fetch:${toolName}`, seq);
				return true;
			}
		}
		return false;
	}
	observeShellCommand(sessionId, command, seq = 0) {
		if (!isUntrustedShellNetworkFetch(command)) return false;
		this.markTainted(sessionId, "shell-fetch", seq);
		return true;
	}
	propagateTaint(childSessionId, parentSessionId, seq = 0) {
		if (!parentSessionId || childSessionId === parentSessionId) return false;
		if (!this.isTainted(childSessionId)) return false;
		this.markTainted(parentSessionId, `subagent:${childSessionId}`, seq);
		return true;
	}
	markTainted(sessionId, source, seq = 0) {
		const list = this.sessions.get(sessionId) ?? [];
		list.push({
			source,
			seq,
			at: Date.now()
		});
		this.sessions.set(sessionId, list);
		this.persist();
		this.audit?.append("system", "taint", `session "${sessionId}" tainted by ${source}`, {
			sessionId,
			source,
			seq
		});
		return this.getState(sessionId);
	}
	isTainted(sessionId) {
		const list = this.sessions.get(sessionId);
		return list !== void 0 && list.length > 0;
	}
	getState(sessionId) {
		const list = this.sessions.get(sessionId) ?? [];
		return {
			sessionId,
			status: list.length > 0 ? "tainted" : "clean",
			sources: list.map((item) => ({ ...item }))
		};
	}
	listTainted() {
		const result = [];
		for (const [sessionId, list] of this.sessions.entries()) if (list.length > 0) result.push({
			sessionId,
			status: "tainted",
			sources: list.map((item) => ({ ...item }))
		});
		return result;
	}
	clearTaint(sessionId, actor) {
		if (actor !== "human") throw new Error(`Ring 0 invariant: only human can clear taint for session "${sessionId}" (got "${actor}")`);
		this.sessions.delete(sessionId);
		this.persist();
		this.audit?.append("human", "taint", `human cleared taint on session "${sessionId}"`, { sessionId });
		return this.getState(sessionId);
	}
};
// src/kernel/watchdog.ts
/**
* Ring 0 Watchdog + Generation MVCC & Auto-Rollback engine.
* Serializes mutations, preserves LKG across snapshot pruning, and rolls back automatically on apply() throw or health anomaly.
*/
var WatchdogKernel = class {
	snapshots = /* @__PURE__ */ new Map();
	watchTurns;
	watchWindowMs;
	audit;
	initialSnapshot;
	restoreSnapshot;
	evaluateLiveFitness;
	generationsPath;
	lkgPath;
	lockChain = Promise.resolve();
	currentGen = 1;
	lkgGen = 1;
	killSwitch = {
		active: false,
		reason: null,
		engagedAt: null
	};
	observation = null;
	lastRollback = null;
	constructor(options) {
		this.watchTurns = Math.max(1, options.watchTurns ?? 3);
		this.watchWindowMs = Math.max(1e3, options.watchWindowMs ?? 6e4);
		this.audit = options.audit;
		this.initialSnapshot = options.initialSnapshot;
		this.restoreSnapshot = options.restoreSnapshot;
		this.evaluateLiveFitness = options.evaluateLiveFitness;
		this.generationsPath = options.stateDir ? join(options.stateDir, "generations.json") : null;
		this.lkgPath = options.stateDir ? join(options.stateDir, "lkg.json") : null;
		if (this.generationsPath && existsSync(this.generationsPath)) this.loadPersisted(this.generationsPath);
		else {
			const base = this.initialSnapshot();
			this.snapshots.set(1, {
				generation: 1,
				createdAt: Date.now(),
				actor: "system",
				summary: "initial LKG baseline",
				promptPatches: { ...base.promptPatches },
				skills: { ...base.skills },
				overlays: { ...base.overlays },
				harnessParams: base.harnessParams ? { ...base.harnessParams } : void 0
			});
			this.persist();
		}
	}
	withLock(fn) {
		const run = this.lockChain.then(fn, fn);
		this.lockChain = run.then(() => void 0, () => void 0);
		return run;
	}
	loadPersisted(path) {
		const raw = JSON.parse(readFileSync(path, "utf8"));
		this.currentGen = raw.currentGen || 1;
		this.lkgGen = raw.lkgGen || 1;
		this.lastRollback = raw.lastRollback ?? null;
		for (const snap of raw.snapshots ?? []) this.snapshots.set(snap.generation, snap);
		if (!this.snapshots.has(1) && this.lkgGen === 1) {
			const base = this.initialSnapshot();
			this.snapshots.set(1, {
				generation: 1,
				createdAt: Date.now(),
				actor: "system",
				summary: "initial LKG baseline",
				...base
			});
		}
	}
	persist() {
		if (!this.generationsPath || !this.lkgPath) return;
		const allSorted = [...this.snapshots.values()].sort((a, b) => a.generation - b.generation);
		let bounded = allSorted;
		if (allSorted.length > 50) {
			const tail = allSorted.slice(-48);
			const keep = /* @__PURE__ */ new Map();
			const lkgSnap = this.snapshots.get(this.lkgGen);
			const curSnap = this.snapshots.get(this.currentGen);
			if (lkgSnap) keep.set(lkgSnap.generation, lkgSnap);
			if (curSnap) keep.set(curSnap.generation, curSnap);
			for (const s of tail) keep.set(s.generation, s);
			bounded = [...keep.values()].sort((a, b) => a.generation - b.generation);
		}
		const payload = {
			currentGen: this.currentGen,
			lkgGen: this.lkgGen,
			snapshots: bounded,
			lastRollback: this.lastRollback
		};
		writeJsonAtomic(this.generationsPath, payload);
		const lkgSnap = this.snapshots.get(this.lkgGen) ?? bounded[0];
		if (lkgSnap) writeJsonAtomic(this.lkgPath, lkgSnap);
	}
	isKillSwitchActive() {
		return this.killSwitch.active;
	}
	getCurrentSnapshot() {
		const snap = this.snapshots.get(this.currentGen);
		return snap ? { ...snap } : void 0;
	}
	getStatus() {
		return {
			currentGen: this.currentGen,
			lkgGen: this.lkgGen,
			killSwitch: { ...this.killSwitch },
			observation: this.observation ? { ...this.observation } : null,
			lastRollback: this.lastRollback ? { ...this.lastRollback } : null
		};
	}
	getLkgScore() {
		return this.snapshots.get(this.lkgGen)?.evalScore ?? 0;
	}
	getCurrentScore() {
		return this.snapshots.get(this.currentGen)?.evalScore ?? 1;
	}
	listGenerations() {
		return [...this.snapshots.values()].sort((a, b) => b.generation - a.generation);
	}
	/** DGM-style scored evolution archive sorted by empirical score descending, then generation descending. */
	listArchive() {
		return [...this.snapshots.values()].map((s) => ({
			generation: s.generation,
			summary: s.summary,
			evalScore: s.evalScore ?? 1,
			isLkg: s.generation === this.lkgGen,
			isCurrent: s.generation === this.currentGen,
			createdAt: s.createdAt
		})).sort((a, b) => b.evalScore - a.evalScore || b.generation - a.generation);
	}
	async beginCandidate(params) {
		return this.withLock(async () => {
			const actor = params.actor ?? "llm";
			if (this.killSwitch.active) {
				const msg = `kill switch is active (${this.killSwitch.reason ?? "no reason"})`;
				this.audit.append("watchdog", "guard", `rejected evolution candidate: ${msg}`, { summary: params.summary });
				return {
					ok: false,
					diagnostics: [msg]
				};
			}
			const probeResult = await params.probe();
			if (!probeResult.ok) {
				this.audit.append(actor, "guard", `probe rejected candidate "${params.summary}"`, { errors: probeResult.errors });
				return {
					ok: false,
					diagnostics: probeResult.errors
				};
			}
			const priorData = this.initialSnapshot();
			const previousSnap = this.snapshots.get(this.currentGen) ?? {
				generation: this.currentGen,
				createdAt: Date.now(),
				actor: "system",
				summary: "pre-candidate baseline",
				...priorData
			};
			try {
				await params.apply();
			} catch (err) {
				const msg = err instanceof Error ? err.message : String(err);
				await this.restoreSnapshot(previousSnap);
				this.audit.append("watchdog", "rollback", `candidate "${params.summary}" threw during apply; reverted cleanly`, { error: msg });
				return {
					ok: false,
					diagnostics: [`apply failed and reverted: ${msg}`]
				};
			}
			const nextGen = Math.max(...this.snapshots.keys(), this.currentGen) + 1;
			const snapData = params.snapshotAfter();
			if (this.snapshots.get(this.currentGen)) {}
			const snapshot = {
				generation: nextGen,
				createdAt: Date.now(),
				actor,
				summary: params.summary,
				promptPatches: { ...snapData.promptPatches },
				skills: { ...snapData.skills },
				overlays: { ...snapData.overlays },
				harnessParams: snapData.harnessParams ? { ...snapData.harnessParams } : void 0,
				evalScore: probeResult.evalScore,
				evalSummary: probeResult.evalSummary
			};
			this.snapshots.set(nextGen, snapshot);
			this.currentGen = nextGen;
			this.observation = {
				active: true,
				targetGen: nextGen,
				turnsRemaining: this.watchTurns,
				expiresAt: Date.now() + this.watchWindowMs
			};
			this.persist();
			this.audit.append(actor, "evolve", `auto-activated Gen ${nextGen}: ${params.summary}`, {
				generation: nextGen,
				lkgGen: this.lkgGen,
				watchTurns: this.watchTurns
			});
			return {
				ok: true,
				generation: nextGen,
				watchingTurns: this.watchTurns
			};
		});
	}
	async reportHealth(event, detail = "") {
		return this.withLock(async () => {
			if (!this.observation || !this.observation.active) return {};
			if (event === "turn_ok") {
				this.observation.turnsRemaining -= 1;
				if (this.observation.turnsRemaining <= 0 || Date.now() >= this.observation.expiresAt) {
					const fitnessCheck = this.evaluateLiveFitness?.(this.currentGen, this.lkgGen);
					if (fitnessCheck?.regressed) {
						const targetGen = this.lkgGen;
						const reason = `live fitness regression (${fitnessCheck.attribution})`;
						await this.rollbackInternal(targetGen, "watchdog", reason);
						return {
							rolledBackTo: targetGen,
							reason
						};
					}
					const curSnap = this.snapshots.get(this.currentGen);
					if (curSnap && fitnessCheck) curSnap.liveFitness = fitnessCheck.candidateScore;
					const promotedGen = this.currentGen;
					this.lkgGen = promotedGen;
					this.observation = null;
					this.persist();
					this.audit.append("watchdog", "evolve", `promoted Gen ${promotedGen} to LKG`, {
						promotedGen,
						liveFitness: fitnessCheck?.candidateScore ?? null
					});
					return { promotedGen };
				}
				return {};
			}
			const reason = `${event}${detail ? `: ${detail}` : ""}`;
			const targetGen = this.lkgGen;
			await this.rollbackInternal(targetGen, "watchdog", reason);
			return {
				rolledBackTo: targetGen,
				reason
			};
		});
	}
	async rollbackInternal(targetGen, actor, reason) {
		const target = this.snapshots.get(targetGen);
		if (!target) throw new Error(`generation ${targetGen} not found in snapshot store`);
		const fromGen = this.currentGen;
		await this.restoreSnapshot(target);
		this.currentGen = target.generation;
		this.observation = null;
		this.lastRollback = {
			fromGen,
			toGen: target.generation,
			reason,
			at: Date.now()
		};
		this.persist();
		this.audit.append(actor, "rollback", `rolled back Gen ${fromGen} -> Gen ${target.generation} (${reason})`, {
			fromGen,
			toGen: target.generation,
			reason
		});
		return target;
	}
	rollbackTo(targetGen, actor, reason) {
		return this.withLock(() => this.rollbackInternal(targetGen, actor, reason));
	}
	engageKillSwitch(reason, actor = "human") {
		this.killSwitch = {
			active: true,
			reason,
			engagedAt: Date.now()
		};
		this.audit.append(actor, "killswitch", `kill switch engaged: ${reason}`, { reason });
		return this.getStatus();
	}
	releaseKillSwitch(actor) {
		if (actor !== "human") throw new Error(`Ring 0 invariant: only human can release kill switch (got "${actor}")`);
		this.killSwitch = {
			active: false,
			reason: null,
			engagedAt: null
		};
		this.audit.append("human", "killswitch", "human released kill switch", {});
		return this.getStatus();
	}
};
// src/memory/store.ts
const VALID_SCOPE_RE = /^(?:user|workspace:.+|project:.+|agent:.+)$/;
const DAY_MS = 864e5;
function isValidScope(scope) {
	return VALID_SCOPE_RE.test(scope.trim());
}
function isScopeAuthorized(requestedScope, authorizedScopes) {
	if (!authorizedScopes || authorizedScopes.length === 0) return true;
	return authorizedScopes.includes(requestedScope);
}
const CJK_RUN_RE = /[\u4e00-\u9fff]{2,}/g;
function tokenize(text) {
	const rawParts = text.toLowerCase().split(/[^a-z0-9_\u4e00-\u9fff]+/i).filter((t) => t.length > 0);
	const tokens = new Set(rawParts);
	for (const part of rawParts) {
		const matches = part.match(CJK_RUN_RE);
		if (!matches) continue;
		for (const run of matches) for (let i = 0; i < run.length - 1; i++) tokens.add(run.slice(i, i + 2));
	}
	return [...tokens];
}
function trustBoost(trust) {
	switch (trust) {
		case "human_confirmed": return 2;
		case "tool_verified": return 1.4;
		case "model_inferred": return 1;
	}
}
var MemoryService = class {
	records = /* @__PURE__ */ new Map();
	filePath;
	audit;
	constructor(options = {}) {
		this.audit = options.audit;
		this.filePath = options.stateDir ? join(options.stateDir, "memory.json") : null;
		if (this.filePath && existsSync(this.filePath)) this.load(this.filePath);
	}
	load(path) {
		const parsed = JSON.parse(readFileSync(path, "utf8"));
		for (const rec of parsed.records ?? []) if (rec && typeof rec.id === "string") this.records.set(rec.id, rec);
	}
	persist() {
		if (!this.filePath) return;
		writeJsonAtomic(this.filePath, {
			schema: 1,
			records: [...this.records.values()]
		});
	}
	findActiveByKey(scope, key) {
		for (const rec of this.records.values()) if (rec.scope === scope && rec.key === key && rec.status === "active") return rec;
	}
	write(input, options) {
		if (!isValidScope(input.scope)) throw new Error(`invalid memory scope "${input.scope}": must be "user", "workspace:<id>", "project:<id>", or "agent:<id>"`);
		const actor = options.actor ?? "llm";
		const trustLevel = input.trustLevel ?? "model_inferred";
		if (actor !== "human" && trustLevel === "human_confirmed") throw new Error("Ring 0 invariant: only human can write trustLevel=\"human_confirmed\"");
		if (actor !== "human" && !isScopeAuthorized(input.scope, options.authorizedScopes)) throw new Error(`Ring 0 invariant: session not authorized to write scope "${input.scope}"`);
		const now = options.now ?? Date.now();
		const existing = this.findActiveByKey(input.scope, input.key);
		let status = "active";
		let quarantineReason = null;
		let conflictWith = null;
		let supersededId;
		if (options.tainted) {
			status = "quarantined";
			quarantineReason = "tainted-session";
		} else if (existing && existing.trustLevel === "human_confirmed" && actor !== "human") {
			status = "quarantined";
			quarantineReason = "conflict-with-human-confirmed";
			conflictWith = existing.id;
		}
		const version = existing ? existing.version + 1 : 1;
		const defaultTtl = input.type === "episodic" ? 30 : input.type === "semantic" && trustLevel === "model_inferred" ? 90 : null;
		const record = {
			id: `mem_${randomUUID().slice(0, 12)}`,
			key: input.key,
			type: input.type,
			scope: input.scope,
			content: input.content,
			tags: [...input.tags ?? []],
			trustLevel,
			status,
			version,
			supersededBy: null,
			conflictWith,
			quarantineReason,
			provenance: {
				sessionId: input.sessionId,
				sourceSeqs: [...input.sourceSeqs ?? []],
				actor
			},
			createdAt: now,
			updatedAt: now,
			lastVerifiedAt: now,
			lastHitAt: now,
			hitCount: 0,
			ttlDays: input.ttlDays !== void 0 ? input.ttlDays : defaultTtl
		};
		if (status === "active" && existing) {
			existing.status = "superseded";
			existing.supersededBy = record.id;
			existing.updatedAt = now;
			supersededId = existing.id;
		}
		this.records.set(record.id, record);
		this.persist();
		this.audit?.append(actor, "memory", `memory write "${input.key}" (${status}, v${version}) in ${input.scope}`, {
			id: record.id,
			status,
			quarantineReason,
			supersededId: supersededId ?? null
		});
		return {
			record: { ...record },
			quarantined: status === "quarantined",
			supersededId,
			reason: quarantineReason ?? void 0
		};
	}
	forget(idOrKey, options = {}) {
		const actor = options.actor ?? "llm";
		if (actor !== "human" && options.tainted) return {
			revoked: [],
			skippedProtectedIds: [],
			blockedReason: "Ring 0 invariant: tainted session cannot forget long-term memory"
		};
		if (actor !== "human" && !options.scope) return {
			revoked: [],
			skippedProtectedIds: [],
			blockedReason: "Ring 0 invariant: non-human forget must specify an explicit authorized scope"
		};
		if (actor !== "human" && options.scope && !isScopeAuthorized(options.scope, options.authorizedScopes)) return {
			revoked: [],
			skippedProtectedIds: [],
			blockedReason: `Ring 0 invariant: session not authorized to forget in scope "${options.scope}"`
		};
		const now = options.now ?? Date.now();
		const revoked = [];
		const skippedProtectedIds = [];
		for (const rec of this.records.values()) {
			if (options.scope && rec.scope !== options.scope) continue;
			if (rec.id !== idOrKey && rec.key !== idOrKey) continue;
			if (rec.status !== "active" && rec.status !== "quarantined") continue;
			if (actor !== "human" && rec.trustLevel === "human_confirmed") {
				skippedProtectedIds.push(rec.id);
				continue;
			}
			rec.status = "revoked";
			rec.updatedAt = now;
			revoked.push({ ...rec });
		}
		if (revoked.length > 0) {
			this.persist();
			this.audit?.append(actor, "memory", `revoked ${revoked.length} memory record(s) for "${idOrKey}"`, {
				ids: revoked.map((r) => r.id),
				skippedProtectedIds,
				reason: options.reason ?? null
			});
		}
		return {
			revoked,
			skippedProtectedIds
		};
	}
	search(params) {
		const requested = Array.isArray(params.scope) ? params.scope : [params.scope];
		const allowedScopes = new Set(params.authorizedScopes && params.authorizedScopes.length > 0 ? requested.filter((s) => params.authorizedScopes.includes(s)) : requested);
		if (allowedScopes.size === 0) return {
			hits: [],
			fencedText: "",
			totalTokens: 0
		};
		const allowedStatuses = new Set(params.includeQuarantined ? ["active", "quarantined"] : ["active"]);
		const allowedTypes = params.types ? new Set(params.types) : null;
		const queryTokens = tokenize(params.query);
		const now = params.now ?? Date.now();
		const scored = [];
		for (const rec of this.records.values()) {
			if (!allowedScopes.has(rec.scope)) continue;
			if (!allowedStatuses.has(rec.status)) continue;
			if (allowedTypes && !allowedTypes.has(rec.type)) continue;
			const haystack = `${rec.key} ${rec.content} ${rec.tags.join(" ")}`.toLowerCase();
			let lexical = 0;
			if (queryTokens.length === 0) lexical = 1;
			else {
				for (const q of queryTokens) if (haystack.includes(q)) lexical += 1;
				if (lexical === 0) continue;
			}
			const recency = 1 / (1 + Math.max(0, (now - rec.updatedAt) / DAY_MS) * .05);
			const score = lexical * trustBoost(rec.trustLevel) * (.7 + .3 * recency);
			scored.push({
				rec,
				score
			});
		}
		scored.sort((a, b) => b.score - a.score);
		const limit = Math.max(1, params.limit ?? 10);
		const maxTokens = Math.max(120, params.maxTokens ?? 1500);
		const hits = [];
		const lines = [];
		let usedTokens = 25;
		for (const item of scored) {
			if (hits.length >= limit) break;
			const line = `- [${item.rec.id} · ${item.rec.type} · ${item.rec.trustLevel} · v${item.rec.version}] ${item.rec.key}: ${item.rec.content} (src=${item.rec.provenance.sessionId})`;
			const cost = estimateTokens(line);
			if (usedTokens + cost > maxTokens) break;
			usedTokens += cost;
			item.rec.hitCount += 1;
			item.rec.lastHitAt = now;
			hits.push({ ...item.rec });
			lines.push(line);
		}
		const scopeLabel = [...allowedScopes].join(",");
		return {
			hits,
			fencedText: lines.length > 0 ? `<memory-context scope="${scopeLabel}" note="Historical reference only; live workspace code and user input take precedence.">\n${lines.join("\n")}\n</memory-context>` : "",
			totalTokens: lines.length > 0 ? usedTokens : 0
		};
	}
	renderCoreContext(scope, maxTokens = 500) {
		const candidates = [...this.records.values()].filter((r) => r.scope === scope && r.status === "active" && r.type === "semantic").sort((a, b) => trustBoost(b.trustLevel) - trustBoost(a.trustLevel) || b.updatedAt - a.updatedAt);
		const lines = [];
		let used = 24;
		for (const rec of candidates) {
			const line = `- [${rec.trustLevel}] ${rec.key}: ${rec.content}`;
			const cost = estimateTokens(line);
			if (used + cost > maxTokens) break;
			used += cost;
			lines.push(line);
		}
		if (lines.length === 0) return "";
		return `<memory-context scope="${scope}" core="true" note="Historical reference only; live workspace facts take precedence.">\n${lines.join("\n")}\n</memory-context>`;
	}
	consolidate(now = Date.now()) {
		const expired = [];
		let remainingActive = 0;
		for (const rec of this.records.values()) {
			if (rec.status !== "active") continue;
			if (rec.ttlDays !== null && rec.trustLevel !== "human_confirmed") {
				if ((now - Math.max(rec.lastVerifiedAt, rec.lastHitAt)) / DAY_MS > rec.ttlDays) {
					rec.status = "superseded";
					rec.updatedAt = now;
					expired.push(rec.id);
					continue;
				}
			}
			remainingActive += 1;
		}
		if (expired.length > 0) {
			this.persist();
			this.audit?.append("system", "memory", `consolidated memory: expired ${expired.length} stale record(s)`, { expired });
		}
		return {
			expired,
			remainingActive
		};
	}
	pinAsHuman(id) {
		const rec = this.records.get(id);
		if (!rec) throw new Error(`memory "${id}" not found`);
		rec.trustLevel = "human_confirmed";
		rec.status = "active";
		rec.quarantineReason = null;
		rec.lastVerifiedAt = Date.now();
		rec.updatedAt = Date.now();
		this.persist();
		this.audit?.append("human", "memory", `human pinned memory "${rec.key}" (${id})`, { id });
		return { ...rec };
	}
	promoteQuarantined(id, actor = "human") {
		const rec = this.records.get(id);
		if (!rec) throw new Error(`memory "${id}" not found`);
		if (rec.status !== "quarantined") return { ...rec };
		const existing = this.findActiveByKey(rec.scope, rec.key);
		const now = Date.now();
		if (existing && existing.id !== rec.id) {
			existing.status = "superseded";
			existing.supersededBy = rec.id;
			existing.updatedAt = now;
		}
		rec.status = "active";
		rec.quarantineReason = null;
		rec.conflictWith = null;
		rec.lastVerifiedAt = now;
		rec.updatedAt = now;
		this.persist();
		this.audit?.append(actor, "memory", `promoted quarantined memory "${rec.key}" (${id})`, { id });
		return { ...rec };
	}
	revoke(id, reason, actor = "human") {
		const rec = this.records.get(id);
		if (!rec) throw new Error(`memory "${id}" not found`);
		rec.status = "revoked";
		rec.updatedAt = Date.now();
		this.persist();
		this.audit?.append(actor, "memory", `revoked memory "${rec.key}" (${id}): ${reason}`, {
			id,
			reason
		});
		return { ...rec };
	}
	getById(id) {
		const rec = this.records.get(id);
		return rec ? { ...rec } : void 0;
	}
	getStats() {
		let active = 0;
		let quarantined = 0;
		let superseded = 0;
		let revoked = 0;
		for (const rec of this.records.values()) if (rec.status === "active") active += 1;
		else if (rec.status === "quarantined") quarantined += 1;
		else if (rec.status === "superseded") superseded += 1;
		else if (rec.status === "revoked") revoked += 1;
		return {
			active,
			quarantined,
			superseded,
			revoked
		};
	}
};
// src/organs/fitness.ts
/**
* Organ #2: Live Runtime Fitness Attribution.
* Tracks operational health per active generation and enables Watchdog to reject/rollback
* candidates whose live runtime fitness regresses compared to the LKG baseline.
*/
var FitnessTracker = class {
	statsByGen = /* @__PURE__ */ new Map();
	ensureGen(gen) {
		let s = this.statsByGen.get(gen);
		if (!s) {
			s = {
				toolCalls: 0,
				toolSuccesses: 0,
				repeatedErrors: 0,
				turns: 0,
				totalTokenBurn: 0,
				verifyPasses: 0,
				verifyFailures: 0
			};
			this.statsByGen.set(gen, s);
		}
		return s;
	}
	recordToolOutcome(gen, params) {
		const s = this.ensureGen(gen);
		s.toolCalls += 1;
		if (params.success) s.toolSuccesses += 1;
		if (params.isRepeatError) s.repeatedErrors += 1;
		s.totalTokenBurn += Math.max(0, params.outputTokens);
	}
	recordVerification(gen, passed) {
		const s = this.ensureGen(gen);
		if (passed) s.verifyPasses += 1;
		else s.verifyFailures += 1;
	}
	recordTurn(gen) {
		const s = this.ensureGen(gen);
		s.turns += 1;
	}
	computeFitness(gen) {
		const s = this.statsByGen.get(gen);
		if (!s || s.toolCalls === 0) return {
			generation: gen,
			sampleSize: 0,
			score: 1,
			breakdown: {
				toolSuccessRate: 1,
				nonRepeatRate: 1,
				verifyRate: 1,
				tokenEfficiency: 1
			}
		};
		const toolSuccessRate = s.toolSuccesses / s.toolCalls;
		const nonRepeatRate = Math.max(0, 1 - s.repeatedErrors / Math.max(1, s.toolCalls));
		const verifyTotal = s.verifyPasses + s.verifyFailures;
		const verifyRate = verifyTotal > 0 ? s.verifyPasses / verifyTotal : 1;
		const avgTokensPerCall = s.totalTokenBurn / s.toolCalls;
		const tokenEfficiency = avgTokensPerCall <= 1500 ? 1 : Math.max(.3, 1 - (avgTokensPerCall - 1500) / 1e4);
		const raw = toolSuccessRate * .45 + nonRepeatRate * .25 + verifyRate * .2 + tokenEfficiency * .1;
		return {
			generation: gen,
			sampleSize: s.toolCalls,
			score: Math.round(raw * 1e3) / 1e3,
			breakdown: {
				toolSuccessRate: Math.round(toolSuccessRate * 1e3) / 1e3,
				nonRepeatRate: Math.round(nonRepeatRate * 1e3) / 1e3,
				verifyRate: Math.round(verifyRate * 1e3) / 1e3,
				tokenEfficiency: Math.round(tokenEfficiency * 1e3) / 1e3
			}
		};
	}
	compareGenerations(candidateGen, lkgGen, minSamples = 3, maxAllowedDrop = .15) {
		const cand = this.computeFitness(candidateGen);
		const base = this.computeFitness(lkgGen);
		if (cand.sampleSize < minSamples || base.sampleSize < minSamples) return {
			comparable: false,
			regressed: false,
			delta: 0,
			candidateScore: cand.score,
			baselineScore: base.score,
			attribution: `insufficient live samples (cand=${cand.sampleSize}, lkg=${base.sampleSize}, min=${minSamples})`
		};
		const delta = Math.round((cand.score - base.score) * 1e3) / 1e3;
		const regressed = delta < -maxAllowedDrop;
		const diffs = [];
		if (Math.abs(cand.breakdown.toolSuccessRate - base.breakdown.toolSuccessRate) >= .1) diffs.push(`toolSuccessRate ${base.breakdown.toolSuccessRate} -> ${cand.breakdown.toolSuccessRate}`);
		if (Math.abs(cand.breakdown.nonRepeatRate - base.breakdown.nonRepeatRate) >= .1) diffs.push(`nonRepeatRate ${base.breakdown.nonRepeatRate} -> ${cand.breakdown.nonRepeatRate}`);
		if (Math.abs(cand.breakdown.verifyRate - base.breakdown.verifyRate) >= .1) diffs.push(`verifyRate ${base.breakdown.verifyRate} -> ${cand.breakdown.verifyRate}`);
		return {
			comparable: true,
			regressed,
			delta,
			candidateScore: cand.score,
			baselineScore: base.score,
			attribution: diffs.length > 0 ? diffs.join("; ") : `delta=${delta}`
		};
	}
};
// src/organs/telemetry.ts
/**
* Organ #1: Substrate Proprioception & Nociception.
* Silently tracks tool execution profiles, memory hit rates, and fold/expand ratios;
* emits actionable FrictionSignals ONLY when genuine pain/friction thresholds trip.
*/
var SubstrateTelemetry = class {
	tools = /* @__PURE__ */ new Map();
	memorySearches = 0;
	memoryZeroHits = 0;
	folds = 0;
	expands = 0;
	recordToolExecution(params) {
		const key = params.toolName.trim() || "unknown";
		let entry = this.tools.get(key);
		if (!entry) {
			entry = {
				calls: 0,
				errors: 0,
				totalChars: 0,
				totalTokens: 0,
				errorSigCounts: /* @__PURE__ */ new Map(),
				lastErrorSig: null
			};
			this.tools.set(key, entry);
		}
		entry.calls += 1;
		entry.totalChars += Math.max(0, params.outputChars);
		entry.totalTokens += Math.ceil(Math.max(0, params.outputChars) / 3.5);
		if (params.isError) {
			entry.errors += 1;
			if (params.errorSig) {
				entry.lastErrorSig = params.errorSig;
				entry.errorSigCounts.set(params.errorSig, (entry.errorSigCounts.get(params.errorSig) ?? 0) + 1);
			}
		}
	}
	recordMemorySearch(hitCount) {
		this.memorySearches += 1;
		if (hitCount === 0) this.memoryZeroHits += 1;
	}
	recordContextFold() {
		this.folds += 1;
	}
	recordContextExpand() {
		this.expands += 1;
	}
	listToolProfiles() {
		return [...this.tools.entries()].map(([name, s]) => ({
			name,
			calls: s.calls,
			errors: s.errors,
			errorRate: s.calls > 0 ? Math.round(s.errors / s.calls * 1e3) / 1e3 : 0,
			avgOutputChars: s.calls > 0 ? Math.round(s.totalChars / s.calls) : 0,
			totalTokenBurn: s.totalTokens,
			lastErrorSig: s.lastErrorSig
		})).sort((a, b) => b.totalTokenBurn - a.totalTokenBurn || b.calls - a.calls);
	}
	detectFrictionSignals(foldThresholdChars) {
		const signals = [];
		for (const [name, s] of this.tools.entries()) {
			const errorRate = s.calls > 0 ? s.errors / s.calls : 0;
			if (s.calls >= 2 && errorRate >= .4) signals.push({
				kind: "tool_high_failure",
				severity: errorRate >= .7 ? "high" : "warn",
				subject: name,
				detail: `${s.errors}/${s.calls} failures (${Math.round(errorRate * 100)}%)`,
				suggestedAction: `evolve_skill or prompt_patch to fix "${name}" usage pattern`
			});
			for (const [sig, count] of s.errorSigCounts.entries()) if (count >= 2) signals.push({
				kind: "repeated_error_loop",
				severity: count >= 3 ? "high" : "warn",
				subject: sig,
				detail: `error signature repeated ${count}x in "${name}"`,
				suggestedAction: "inspect root cause with self_inspect or switch strategy via speculative_branch"
			});
			const avgChars = s.calls > 0 ? s.totalChars / s.calls : 0;
			if (s.calls >= 2 && avgChars > foldThresholdChars * 2) signals.push({
				kind: "token_burn_hotspot",
				severity: "warn",
				subject: name,
				detail: `avg output ${Math.round(avgChars)} chars (${estimateTokens("x".repeat(Math.round(avgChars)))} tok/call)`,
				suggestedAction: `self_tune toolFoldThresholdChars or constrain "${name}" output flags`
			});
		}
		if (this.folds >= 3 && this.expands / this.folds > .6) signals.push({
			kind: "fold_thrashing",
			severity: "warn",
			subject: "context-folding",
			detail: `${this.expands} expands across ${this.folds} folds (${Math.round(this.expands / this.folds * 100)}%)`,
			suggestedAction: "self_tune higher toolFoldThresholdChars so relevant details stay inline"
		});
		if (this.memorySearches >= 3 && this.memoryZeroHits / this.memorySearches >= .6) signals.push({
			kind: "memory_low_hit",
			severity: "warn",
			subject: "memory-search",
			detail: `${this.memoryZeroHits}/${this.memorySearches} queries returned 0 hits`,
			suggestedAction: "memory_write missing domain facts or broaden search keywords"
		});
		return signals;
	}
	getSubstrateReport(foldThresholdChars) {
		const signals = this.detectFrictionSignals(foldThresholdChars);
		return {
			tools: this.listToolProfiles().slice(0, 15),
			memory: {
				searches: this.memorySearches,
				zeroHits: this.memoryZeroHits,
				hitRate: this.memorySearches > 0 ? Math.round((this.memorySearches - this.memoryZeroHits) / this.memorySearches * 1e3) / 1e3 : 1
			},
			context: {
				folds: this.folds,
				expands: this.expands,
				expandToFoldRatio: this.folds > 0 ? Math.round(this.expands / this.folds * 1e3) / 1e3 : 0
			},
			frictionSignals: signals
		};
	}
};
// src/index.ts
const name = "dsh-autonomy";
const inject = [
	"tools",
	"systemPrompt",
	"sessionProjections"
];
function renderJson(_args, value) {
	return [{
		type: "text",
		text: JSON.stringify(value)
	}];
}
const toolOutput = {
	schema: {
		type: "object",
		additionalProperties: true
	},
	render: renderJson
};
function sessionIdOf(exec, fallback = "default") {
	return exec.agent?.session?.id ?? exec.agent?.id ?? fallback;
}
function authorizedScopesFor(exec) {
	const scopes = [`project:${exec.agent?.session?.id ?? exec.agent?.id ?? "default"}`];
	if (exec.agent?.id) scopes.push(`agent:${exec.agent.id}`);
	const parentSid = exec.agent?.session?.header?.parentSession ?? exec.agent?.session?.header?.parentSessionId;
	if (parentSid) scopes.push(`project:${parentSid}`);
	return scopes;
}
function extractFilePathArg(rawArgs) {
	let obj = rawArgs;
	if (typeof rawArgs === "string") try {
		obj = JSON.parse(rawArgs);
	} catch {
		return null;
	}
	if (!obj || typeof obj !== "object") return null;
	const record = obj;
	for (const key of [
		"path",
		"Path",
		"file_path",
		"filePath",
		"target",
		"file"
	]) if (typeof record[key] === "string" && record[key].trim()) return record[key].trim();
	return null;
}
function resolveScopeFromArgsOrSession(scope, sessionId) {
	return scope && scope.trim() ? scope.trim() : `project:${sessionId}`;
}
function extractResultText(raw) {
	if (typeof raw === "string") return raw;
	if (Array.isArray(raw)) return extractContentBlocksText(raw);
	if (raw && typeof raw === "object") {
		const obj = raw;
		if (obj.message?.content !== void 0) return extractContentBlocksText(obj.message.content);
		if (obj.content !== void 0) return extractContentBlocksText(obj.content);
		if (typeof obj.text === "string") return obj.text;
	}
	return "";
}
async function apply(ctx, config = {}) {
	const stateDir = config.stateDir ?? process.env.DSH_AUTONOMY_STATE_DIR ?? (config.persist ? join(process.env.DSH_HOME || join(homedir(), ".dsh"), "autonomy") : void 0);
	const audit = new AuditJournal({ stateDir });
	const taint = new TaintTracker({
		stateDir,
		audit
	});
	const context = new ContextGovernor({
		stateDir,
		maxTokens: config.maxContextTokens,
		toolFoldThresholdChars: config.toolFoldThresholdChars,
		audit
	});
	const memory = new MemoryService({
		stateDir,
		audit
	});
	const evalOracle = new EvalOracle();
	const quarantineReader = new QuarantineReader({
		audit,
		isolatedExtractor: config.isolatedExtractor
	});
	const reflex = new ReflexEngine({
		memory,
		taint,
		audit
	});
	const verifier = new VerificationGate(config.verifiers ?? []);
	const speculativeJudge = new SpeculativeBranchJudge({ audit });
	const substrate = new SubstrateTelemetry();
	const fitness = new FitnessTracker();
	let watchdog;
	const policyEngine = new PolicyEngine({
		stateDir,
		isKillSwitchActive: () => watchdog?.isKillSwitchActive() ?? false,
		onDenied: (toolName, reason, ruleId) => {
			audit.append("watchdog", "guard", `blocked tool "${toolName}" via ${ruleId}: ${reason}`, {
				toolName,
				ruleId,
				reason
			});
		}
	});
	const evolver = new SelfEvolver({
		stateDir,
		getSkills: () => ctx.get?.("skills"),
		getLoader: () => ctx.get?.("loader"),
		taint,
		context,
		audit,
		evalOracle,
		policyEngine,
		onOverlayChanged: config.onOverlayChanged
	});
	watchdog = new WatchdogKernel({
		stateDir,
		watchTurns: config.watchTurns,
		watchWindowMs: config.watchWindowMs,
		audit,
		initialSnapshot: () => evolver.captureSnapshotData(),
		restoreSnapshot: (snap) => evolver.restoreSnapshotData(snap),
		evaluateLiveFitness: (candGen, lkgGen) => {
			const cmp = fitness.compareGenerations(candGen, lkgGen);
			return {
				regressed: cmp.regressed,
				attribution: cmp.attribution,
				candidateScore: cmp.candidateScore
			};
		}
	});
	evolver.attachWatchdog(watchdog);
	const startupSnap = watchdog.getCurrentSnapshot();
	if (startupSnap && (startupSnap.generation > 1 || Object.keys(startupSnap.skills).length > 0)) await evolver.restoreSnapshotData(startupSnap);
	const leases = new LeaseManager({
		audit,
		policyEngine,
		isKillSwitchActive: () => watchdog.isKillSwitchActive()
	});
	const contextProjection = await ctx.sessionProjections.register(createContextProjectionDef(context.maxTokens));
	ctx.effect(() => async () => {
		await contextProjection.dispose();
	});
	const taintProjection = await ctx.sessionProjections.register(createTaintProjectionDef());
	ctx.effect(() => async () => {
		await taintProjection.dispose();
	});
	const consecutiveToolErrors = /* @__PURE__ */ new Map();
	const getTelemetry = () => {
		const wdStatus = watchdog.getStatus();
		const frictionSignals = substrate.detectFrictionSignals(context.toolFoldThresholdChars);
		return {
			schema: 1,
			watchdog: wdStatus,
			audit: {
				...audit.getStats(),
				chainValid: audit.isChainValid()
			},
			taint: {
				taintedSessions: taint.listTainted().length,
				sessions: taint.listTainted()
			},
			leases: {
				activeCount: leases.listActive().length,
				items: leases.listActive()
			},
			memory: memory.getStats(),
			context: context.getMetrics(),
			eval: {
				currentScore: watchdog.getCurrentScore(),
				lkgScore: watchdog.getLkgScore(),
				archiveSize: watchdog.listGenerations().length
			},
			policy: policyEngine.getStats(),
			quarantine: quarantineReader.getStats(),
			fitness: {
				currentScore: fitness.computeFitness(wdStatus.currentGen).score,
				lkgScore: fitness.computeFitness(wdStatus.lkgGen).score,
				sampleSize: fitness.computeFitness(wdStatus.currentGen).sampleSize
			},
			frictionSignals: frictionSignals.map((s) => ({
				kind: s.kind,
				severity: s.severity,
				subject: s.subject,
				detail: s.detail
			})),
			harnessParams: evolver.getHarnessParams(),
			reflex: reflex.getStats(),
			verifier: verifier.getStats()
		};
	};
	const autonomyHandle = {
		getTelemetry,
		audit,
		taint,
		context,
		memory,
		leases,
		evolver,
		watchdog,
		evalOracle,
		policyEngine,
		quarantineReader,
		reflex,
		verifier,
		speculativeJudge,
		substrate,
		fitness,
		listArchive: () => watchdog.listArchive(),
		registerVerifier: verifier.register.bind(verifier),
		rollbackTo: (gen, reason) => watchdog.rollbackTo(gen, "human", reason),
		engageKillSwitch: (reason) => watchdog.engageKillSwitch(reason, "human"),
		releaseKillSwitch: () => watchdog.releaseKillSwitch("human"),
		clearTaint: (sessionId) => taint.clearTaint(sessionId, "human"),
		reportHealth: (event, detail) => watchdog.reportHealth(event, detail)
	};
	if (ctx.provide) ctx.effect(() => ctx.provide("autonomy", autonomyHandle));
	else {
		ctx.autonomy = autonomyHandle;
		ctx.effect(() => () => {
			delete ctx.autonomy;
		});
	}
	ctx.effect(() => ctx.systemPrompt.section({
		name: CONSTITUTIONAL_SECTION_NAME,
		order: 50,
		text: CONSTITUTIONAL_HEAD,
		interpolate: false
	}));
	ctx.effect(() => ctx.systemPrompt.section({
		name: DYNAMIC_STRATEGY_SECTION_NAME,
		order: 880,
		text: () => context.renderDynamicPrompt(),
		interpolate: false
	}));
	ctx.effect(() => ctx.systemPrompt.context({
		name: "dsh-autonomy/self-awareness",
		order: 950,
		required: true,
		interpolate: false,
		text: (assembleCtx) => {
			const agent = assembleCtx.agent ?? (typeof assembleCtx.scope === "object" && assembleCtx.scope !== null ? assembleCtx.scope : void 0);
			const sessionSvc = ctx.get?.("sessions");
			const sid = agent?.session?.id ?? agent?.id ?? (typeof assembleCtx.scope === "string" && assembleCtx.scope ? assembleCtx.scope : "default");
			const candidateSession = agent?.session ?? sessionSvc?.get?.(sid);
			let sessionState = null;
			let projectedTainted = false;
			if (candidateSession) {
				try {
					sessionState = contextProjection.stateOf(candidateSession);
				} catch {
					sessionState = null;
				}
				try {
					projectedTainted = taintProjection.stateOf(candidateSession).status === "tainted";
				} catch {
					projectedTainted = false;
				}
			}
			const telemetrySnap = getTelemetry();
			const reflectionHint = buildReflectionHint({
				frictionSignals: substrate.detectFrictionSignals(context.toolFoldThresholdChars),
				lastRollbackReason: telemetrySnap.watchdog.lastRollback?.reason,
				lastDistilledReflex: reflex.getLastDistilled(sid)?.signature
			});
			const awareness = renderSelfAwarenessSnapshot(telemetrySnap, sid, context.getPins(sid), sessionState, projectedTainted, {
				workingSet: context.getWorkingSet(sid),
				reflectionHint
			});
			const coreMem = memory.renderCoreContext(`project:${sid}`, evolver.getHarnessParams().memoryCoreBudget);
			return coreMem ? `${awareness}\n\n${coreMem}` : awareness;
		}
	}));
	ctx.effect(() => ctx.tools.guard((exec) => evaluateToolGuard(exec, {
		stateDir,
		isKillSwitchActive: () => watchdog.isKillSwitchActive(),
		policyEngine
	})));
	const toolGate = createToolGate({
		alwaysExposeMetaTools: config.alwaysExposeMetaTools,
		getWatchdogStatus: () => watchdog.getStatus(),
		getWatermark: (sid) => {
			const s = (ctx.get?.("sessions"))?.get?.(sid);
			if (!s) return "normal";
			try {
				return contextProjection.stateOf(s).watermark;
			} catch {
				return "normal";
			}
		},
		hasPins: (sid) => Object.keys(context.getPins(sid)).length > 0,
		getActiveFrictionCount: () => substrate.detectFrictionSignals(context.toolFoldThresholdChars).length
	});
	const inspectSchema = object({ section: _enum([
		"overview",
		"audit",
		"generations",
		"leases",
		"context",
		"memory",
		"topology",
		"substrate",
		"fitness"
	]).default("overview") }).strict();
	ctx.effect(() => ctx.tools.register({
		name: "self_inspect",
		description: "读取本体实时仪表盘：世代与 LKG、审计链、上下文、记忆、租约、拓扑、痛觉摩擦信号（substrate）或运行态适应度（fitness）。",
		parameters: toJSONSchema(inspectSchema),
		output: toolOutput,
		isConcurrencySafe: () => true,
		execute: async (args, exec) => {
			const { section } = inspectSchema.parse(args);
			return buildInspectReport(section, sessionIdOf(exec), {
				ctx,
				telemetry: getTelemetry,
				audit,
				watchdog,
				taint,
				leases,
				memory,
				context,
				evolver,
				substrate,
				fitness
			});
		}
	}));
	const pinSchema = object({
		action: _enum(["pin", "unpin"]),
		key: string().min(1),
		value: string().optional(),
		flushNow: boolean().optional()
	}).strict();
	ctx.effect(() => ctx.tools.register({
		name: "context_pin",
		description: "在 Zone 1 工作台锁定或取消锁定核心目标与约束（默认在 Turn 边界批量提交以保护 KV-Cache 前缀）。",
		parameters: toJSONSchema(pinSchema),
		output: toolOutput,
		execute: async (args, exec) => {
			const parsed = pinSchema.parse(args);
			const sid = sessionIdOf(exec);
			const staged = parsed.action === "pin" ? context.stagePin(sid, parsed.key, parsed.value ?? "") : context.stageUnpin(sid, parsed.key);
			if (parsed.flushNow) return {
				...staged,
				flushed: context.flushTurnBoundary(sid)
			};
			return staged;
		}
	}));
	const compactSchema = object({
		startSeq: number().int(),
		endSeq: number().int(),
		summary: string().min(1),
		rejectedPaths: array(string()).optional()
	}).strict();
	ctx.effect(() => ctx.tools.register({
		name: "context_compact",
		description: "将历史事件区间 [startSeq, endSeq] 折叠为 Surface replace 摘要（自动保护 node[0] 系统头并构造合法 UserMessage），不破坏原始 SessionEvent。",
		parameters: toJSONSchema(compactSchema),
		output: toolOutput,
		execute: async (args, exec) => {
			const parsed = compactSchema.parse(args);
			return context.compactRange(exec.agent?.session, sessionIdOf(exec), parsed);
		}
	}, { when: toolGate.whenFor("context_compact") }));
	const expandSchema = object({
		seq: number().int().min(1).optional(),
		callId: string().min(1).optional(),
		offset: number().int().min(0).default(0),
		limitChars: number().int().min(1).max(32e3).default(8e3)
	}).strict();
	ctx.effect(() => ctx.tools.register({
		name: "context_expand",
		description: "按 callId 或事件 seq 指针按需展开被自动折叠的大型工具输出原文（虚拟内存换页）。",
		parameters: toJSONSchema(expandSchema),
		output: toolOutput,
		isConcurrencySafe: () => true,
		execute: async (args, exec) => {
			const parsed = expandSchema.parse(args);
			if (parsed.seq === void 0 && parsed.callId === void 0) return {
				found: false,
				error: "must provide seq or callId"
			};
			const res = context.expandEvent(sessionIdOf(exec), {
				seq: parsed.seq,
				callId: parsed.callId,
				offset: parsed.offset,
				limitChars: parsed.limitChars
			});
			if (res.found) substrate.recordContextExpand();
			return res;
		}
	}));
	const promptPatchSchema = object({
		name: string().min(1),
		text: string()
	}).strict();
	ctx.effect(() => ctx.tools.register({
		name: "prompt_patch",
		description: "自主调整动态工作策略 Prompt 段落（通过 Watchdog 世代快照并拦截 tainted 会话；Ring 0 宪法头只读）。",
		parameters: toJSONSchema(promptPatchSchema),
		output: toolOutput,
		execute: async (args, exec) => {
			const { name: patchName, text } = promptPatchSchema.parse(args);
			return evolver.evolvePromptPatch({
				sessionId: sessionIdOf(exec),
				name: patchName,
				text
			});
		}
	}));
	const memSearchSchema = object({
		query: string(),
		scope: string().optional(),
		types: array(_enum([
			"episodic",
			"semantic",
			"procedural"
		])).optional(),
		includeQuarantined: boolean().default(false),
		limit: number().int().min(1).max(30).default(10),
		maxTokens: number().int().min(120).max(4e3).default(1500)
	}).strict();
	ctx.effect(() => ctx.tools.register({
		name: "memory_search",
		description: "按授权作用域硬隔离检索跨会话长期记忆（含语义/情景/程序性记忆与版本溯源围栏输出）。",
		parameters: toJSONSchema(memSearchSchema),
		output: toolOutput,
		isConcurrencySafe: () => true,
		execute: async (args, exec) => {
			const parsed = memSearchSchema.parse(args);
			const sid = sessionIdOf(exec);
			const authScopes = [...authorizedScopesFor(exec), "user"];
			const res = memory.search({
				query: parsed.query,
				scope: resolveScopeFromArgsOrSession(parsed.scope, sid),
				authorizedScopes: authScopes,
				types: parsed.types,
				includeQuarantined: parsed.includeQuarantined,
				limit: parsed.limit,
				maxTokens: Math.min(parsed.maxTokens, evolver.getHarnessParams().maxSearchTokens)
			});
			substrate.recordMemorySearch(res.hits.length);
			return res;
		}
	}));
	const memWriteSchema = object({
		key: string().min(1),
		type: _enum([
			"episodic",
			"semantic",
			"procedural"
		]).default("semantic"),
		scope: string().optional(),
		content: string().min(1),
		tags: array(string()).optional(),
		trustLevel: _enum(["tool_verified", "model_inferred"]).optional(),
		ttlDays: number().int().min(1).nullable().optional(),
		sourceSeqs: array(number().int()).optional()
	}).strict();
	ctx.effect(() => ctx.tools.register({
		name: "memory_write",
		description: "在干净会话中默认直写激活长期记忆并建立 MVCC 版本链；若会话处于 tainted 污点态则自动进入隔离区。",
		parameters: toJSONSchema(memWriteSchema),
		output: toolOutput,
		execute: async (args, exec) => {
			const parsed = memWriteSchema.parse(args);
			const sid = sessionIdOf(exec);
			return memory.write({
				...parsed,
				scope: resolveScopeFromArgsOrSession(parsed.scope, sid),
				sessionId: sid
			}, {
				tainted: taint.isTainted(sid),
				actor: "llm",
				authorizedScopes: authorizedScopesFor(exec)
			});
		}
	}));
	const memForgetSchema = object({
		idOrKey: string().min(1),
		scope: string().optional(),
		reason: string().optional()
	}).strict();
	ctx.effect(() => ctx.tools.register({
		name: "memory_forget",
		description: "软吊销授权作用域内非人类确认的过时长期记忆（拒绝 tainted 会话及跨作用域批量删除）。",
		parameters: toJSONSchema(memForgetSchema),
		output: toolOutput,
		execute: async (args, exec) => {
			const parsed = memForgetSchema.parse(args);
			const sid = sessionIdOf(exec);
			const targetScope = resolveScopeFromArgsOrSession(parsed.scope, sid);
			const res = memory.forget(parsed.idOrKey, {
				scope: targetScope,
				actor: "llm",
				tainted: taint.isTainted(sid),
				authorizedScopes: authorizedScopesFor(exec),
				reason: parsed.reason
			});
			return {
				revokedCount: res.revoked.length,
				revoked: res.revoked,
				skippedProtectedIds: res.skippedProtectedIds,
				blockedReason: res.blockedReason ?? null,
				sessionId: sid
			};
		}
	}));
	const leaseSchema = object({
		action: _enum(["acquire", "release"]),
		capability: string().optional(),
		leaseId: string().optional(),
		ttlTurns: number().int().min(1).max(50).optional(),
		reason: string().optional()
	}).strict();
	ctx.effect(() => ctx.tools.register({
		name: "capability_lease",
		description: "为当前会话 agent.ctx 动态挂载或归还真实 Tier 2 能力租约（如 strict-readonly-mode / concise-output-mode / verbose-trace-mode，带 TTL 与 LIFO 清理）。",
		parameters: toJSONSchema(leaseSchema),
		output: toolOutput,
		execute: async (args, exec) => {
			const parsed = leaseSchema.parse(args);
			const sid = sessionIdOf(exec);
			if (parsed.action === "release") {
				if (!parsed.leaseId) return {
					ok: false,
					error: "leaseId is required for release"
				};
				return leases.releaseLease(parsed.leaseId, parsed.reason ?? "manual release", sid);
			}
			return leases.requestLease({
				sessionId: sid,
				capability: parsed.capability ?? "",
				ttlTurns: parsed.ttlTurns,
				reason: parsed.reason ?? "session task requirement",
				agentCtx: exec.agent?.ctx ?? ctx
			});
		}
	}));
	const evolveSkillSchema = object({
		name: string().min(2),
		description: string().min(1),
		content: string().min(1)
	}).strict();
	ctx.effect(() => ctx.tools.register({
		name: "evolve_skill",
		description: "自主创建或更新可复用 Skill，通过不可变探针即刻生成 Gen N+1 并自动热生效（Watchdog 观察保底）。",
		parameters: toJSONSchema(evolveSkillSchema),
		output: toolOutput,
		execute: async (args, exec) => {
			const parsed = evolveSkillSchema.parse(args);
			return evolver.evolveSkill({
				...parsed,
				sessionId: sessionIdOf(exec)
			});
		}
	}));
	const evolveOverlaySchema = object({
		action: _enum(["upsert", "remove"]),
		id: string().min(2),
		pluginName: string().optional(),
		config: record(string(), unknown()).optional(),
		inject: array(string()).optional(),
		dependsOn: array(string()).optional()
	}).strict();
	ctx.effect(() => ctx.tools.register({
		name: "evolve_cordis_overlay",
		description: "自主装配或移除非核心 Cordis Overlay 插件：自动校验非保护内核/无依赖环/非污点态后生成 Gen N+1 并同步 Cordis Loader。",
		parameters: toJSONSchema(evolveOverlaySchema),
		output: toolOutput,
		execute: async (args, exec) => {
			const parsed = evolveOverlaySchema.parse(args);
			return evolver.evolveCordisOverlay({
				...parsed,
				sessionId: sessionIdOf(exec)
			});
		}
	}, { when: toolGate.whenFor("evolve_cordis_overlay") }));
	const rollbackSchema = object({
		targetGen: number().int().min(1).optional(),
		reason: string().min(1)
	}).strict();
	ctx.effect(() => ctx.tools.register({
		name: "evolve_rollback",
		description: "自主将系统立即时间旅行回滚到指定历史世代或上一个 LKG（Last-Known-Good）基线。",
		parameters: toJSONSchema(rollbackSchema),
		output: toolOutput,
		execute: async (args) => {
			const parsed = rollbackSchema.parse(args);
			const target = parsed.targetGen ?? watchdog.getStatus().lkgGen;
			const snap = await watchdog.rollbackTo(target, "llm", parsed.reason);
			return {
				rolledBackTo: snap.generation,
				summary: snap.summary
			};
		}
	}, { when: toolGate.whenFor("evolve_rollback") }));
	const quarantineSchema = object({
		sourceLabel: string().min(1),
		rawContent: string().min(1),
		fields: array(object({
			name: string().min(1),
			type: _enum([
				"string",
				"number",
				"boolean",
				"string_array"
			]),
			maxLength: number().int().min(16).max(2e3).optional(),
			pattern: string().optional()
		}).strict()).min(1).max(20)
	}).strict();
	ctx.effect(() => ctx.tools.register({
		name: "quarantine_extract",
		description: "在无特权 CaMeL 隔离数据面中清洗不可信外部文本并抽取严格类型化字段（中和提示词注入指令，主会话保持 clean 不被污点锁死）。",
		parameters: toJSONSchema(quarantineSchema),
		output: toolOutput,
		isConcurrencySafe: () => true,
		execute: async (args, exec) => {
			const parsed = quarantineSchema.parse(args);
			return quarantineReader.extract({
				sessionId: sessionIdOf(exec),
				sourceLabel: parsed.sourceLabel,
				rawContent: parsed.rawContent,
				fields: parsed.fields
			});
		}
	}));
	const speculativeSchema = object({ candidates: array(object({
		id: string().min(1),
		hypothesis: string().min(1),
		testsPassed: boolean(),
		typecheckPassed: boolean(),
		diffLines: number().int().min(0),
		stepsUsed: number().int().min(1),
		runtimeErrors: number().int().min(0),
		summary: string().min(1)
	}).strict()).min(1).max(8) }).strict();
	ctx.effect(() => ctx.tools.register({
		name: "speculative_branch",
		description: "对多条并行尝试分支执行实证打分裁决（测试/类型/零错误优先，兼顾最小 Diff 与步数），选出最优合并分支。",
		parameters: toJSONSchema(speculativeSchema),
		output: toolOutput,
		isConcurrencySafe: () => true,
		execute: async (args) => {
			const { candidates } = speculativeSchema.parse(args);
			return speculativeJudge.selectBest(candidates);
		}
	}, { when: toolGate.whenFor("speculative_branch") }));
	const selfTuneSchema = object({
		reason: string().min(1),
		patch: object({
			toolFoldThresholdChars: number().int().optional(),
			watermarkSoft: number().optional(),
			watermarkMedium: number().optional(),
			memoryCoreBudget: number().int().optional(),
			maxSearchTokens: number().int().optional(),
			maxVerifyRetries: number().int().optional()
		}).strict()
	}).strict();
	ctx.effect(() => ctx.tools.register({
		name: "self_tune",
		description: "在 Ring 0 安全边界内自主调优 Harness 运行参数（折叠阈值、压缩水位、核心记忆预算等），纳入世代快照与 Watchdog 自动回滚。",
		parameters: toJSONSchema(selfTuneSchema),
		output: toolOutput,
		execute: async (args, exec) => {
			const parsed = selfTuneSchema.parse(args);
			return evolver.evolveHarnessParams({
				sessionId: sessionIdOf(exec),
				patch: parsed.patch,
				reason: parsed.reason
			});
		}
	}, { when: toolGate.whenFor("self_tune") }));
	if (ctx.on) {
		ctx.effect(() => ctx.on("tools/post-execute", async (rawExec, rawResult, rawNext) => {
			const next = rawNext;
			const decision = next ? await next() : { kind: "accept" };
			const exec = rawExec;
			const result = rawResult;
			if (!exec?.name) return decision;
			const sid = sessionIdOf(exec);
			const curGen = watchdog.getStatus().currentGen;
			const rawText = extractResultText(decision.content ?? result?.content);
			const isError = Boolean(result?.isError || decision.kind === "block");
			const errorSig = isError ? normalizeErrorSignature(exec.name, rawText || "error") : void 0;
			substrate.recordToolExecution({
				toolName: exec.name,
				isError,
				outputChars: rawText.length,
				errorSig
			});
			const statsMap = substrate.listToolProfiles().find((p) => p.name === exec?.name?.trim());
			const isRepeatErr = Boolean(isError && errorSig && statsMap && statsMap.errors >= 2 && statsMap.lastErrorSig === errorSig);
			fitness.recordToolOutcome(curGen, {
				success: !isError,
				isRepeatError: isRepeatErr,
				outputTokens: estimateTokens(rawText)
			});
			if (decision.kind !== "accept") return decision;
			if (result?.isError) {
				context.recordLastError(sid, rawText);
				const { signature, matchedReflex } = reflex.observeFailure(sid, exec.name, rawText, 0, authorizedScopesFor({ agent: exec.agent }));
				if (matchedReflex) {
					const msg = reflex.buildReflexContextMessage(signature, matchedReflex);
					const prevContexts = Array.isArray(decision.additionalContexts) ? decision.additionalContexts : [];
					return {
						...decision,
						additionalContexts: [...prevContexts, msg]
					};
				}
				return decision;
			}
			context.recordLastError(sid, null);
			if (FILE_WRITE_TOOLS.has(exec.name.trim())) {
				const fp = extractFilePathArg(exec.arguments);
				if (fp) {
					verifier.recordFileMutation(sid, fp);
					context.recordActiveFile(sid, fp);
				}
			}
			reflex.observeSuccess(sid, exec.name, rawText.slice(0, 200) || "succeeded", `project:${sid}`, 0);
			if (Object.hasOwn(decision, "value") || !exec.callId || !rawText) return decision;
			const folded = context.foldToolResultByCallId(sid, exec.callId, exec.name, rawText);
			if (!folded.folded) return decision;
			substrate.recordContextFold();
			return {
				...decision,
				content: [{
					type: "text",
					text: folded.text
				}]
			};
		}));
		ctx.effect(() => ctx.on("session/event", async (rawSession, rawEvent) => {
			const session = rawSession;
			const event = rawEvent;
			if (!session?.id || !event) return;
			if (event.type === "tool/call" && event.data && typeof event.data === "object") {
				const data = event.data;
				if (typeof data.name === "string") {
					taint.observeToolCall(session.id, data.name, event.seq, data.arguments);
					if (FILE_WRITE_TOOLS.has(data.name.trim())) {
						const fp = extractFilePathArg(data.arguments);
						if (fp) {
							verifier.recordFileMutation(session.id, fp);
							context.recordActiveFile(session.id, fp);
						}
					}
				}
			}
			if (event.type === "tool/result" && event.data && typeof event.data === "object") {
				const payload = event.data;
				const callId = typeof payload.message?.toolCallId === "string" ? payload.message.toolCallId : void 0;
				if (callId) context.linkSeqToCallId(session.id, event.seq, callId);
				else {
					const rawText = extractResultText(payload);
					if (rawText) context.foldToolResult(session.id, event.seq, typeof payload.name === "string" ? payload.name : "tool", rawText);
				}
				if (payload.message?.isError === true) {
					const errText = extractResultText(payload.message.content ?? payload);
					const toolName = typeof payload.message.name === "string" ? payload.message.name : typeof payload.name === "string" ? payload.name : "tool";
					reflex.observeFailure(session.id, toolName, errText, event.seq, [`project:${session.id}`]);
					const count = (consecutiveToolErrors.get(session.id) ?? 0) + 1;
					consecutiveToolErrors.set(session.id, count);
					if (count >= 3) {
						consecutiveToolErrors.set(session.id, 0);
						await watchdog.reportHealth("loop_detected", `3 consecutive tool errors in session "${session.id}"`);
					}
				} else {
					consecutiveToolErrors.set(session.id, 0);
					if (typeof payload.name === "string" || typeof payload.message?.name === "string") {
						const toolName = typeof payload.message?.name === "string" ? payload.message.name : payload.name;
						const okText = extractResultText(payload.message?.content ?? payload);
						reflex.observeSuccess(session.id, toolName, okText.slice(0, 200) || "succeeded", `project:${session.id}`, event.seq);
					}
				}
			}
		}));
		ctx.effect(() => ctx.on("agent/error", async (rawPayload) => {
			const payload = rawPayload ?? {};
			const msg = payload.error instanceof Error ? payload.error.message : String(payload.error ?? "agent/error");
			const sid = payload.agent?.session?.id ?? payload.agent?.id ?? "unknown";
			await watchdog.reportHealth("runtime_error", `agent(${sid}) turn=${payload.turn ?? "?"} step=${payload.step ?? "?"}: ${msg}`);
		}));
		ctx.effect(() => ctx.on("subagent/end", (rawPayload) => {
			const payload = rawPayload ?? {};
			const childSid = payload.id ?? payload.sessionId ?? payload.agent?.session?.id ?? payload.agent?.id;
			const parentSid = payload.parentSessionId ?? payload.parentSession ?? payload.parent?.session?.id ?? payload.agent?.session?.header?.parentSession ?? payload.agent?.session?.header?.parentSessionId;
			if (childSid && parentSid) taint.propagateTaint(childSid, parentSid, payload.seq ?? 0);
		}));
		ctx.effect(() => ctx.on("agent/turn-stopping", async (rawArg) => {
			const info = rawArg ?? {};
			const sid = info.agent?.session?.id ?? info.agent?.id ?? info.sessionId ?? "default";
			const curGen = watchdog.getStatus().currentGen;
			const gateOutcome = await verifier.onTurnStopping(sid, info.agent, evolver.getHarnessParams().maxVerifyRetries, info.signal);
			if (gateOutcome.action === "passed") fitness.recordVerification(curGen, true);
			else if (gateOutcome.action === "steered" || gateOutcome.action === "exhausted") fitness.recordVerification(curGen, false);
			context.flushTurnBoundary(sid);
			await leases.tickTurn(sid);
			if (gateOutcome.action !== "steered") {
				fitness.recordTurn(curGen);
				await watchdog.reportHealth("turn_ok");
			}
		}));
		ctx.effect(() => ctx.on("session/disposed", (rawSession) => {
			const sid = typeof rawSession === "string" ? rawSession : rawSession?.id;
			if (!sid) return;
			context.disposeSession(sid);
			verifier.disposeSession(sid);
			reflex.disposeSession(sid);
			consecutiveToolErrors.delete(sid);
		}));
	}
	ctx.effect(() => async () => {
		evolver.dispose();
		await leases.disposeAll();
	});
	ctx.logger?.info?.("dsh-autonomy initialized (5%% Ring 0 + 95%% Optimistic Autonomy)");
}
export { AuditJournal, ContextGovernor, EvalOracle, FitnessTracker, LeaseManager, MemoryService, PolicyEngine, QuarantineReader, ReflexEngine, SelfEvolver, SpeculativeBranchJudge, SubstrateTelemetry, TaintTracker, VerificationGate, WatchdogKernel, apply, buildInspectReport, buildReflectionHint, createContextProjectionDef, createTaintProjectionDef, createToolGate, evaluateToolGuard, inject, name, normalizeErrorSignature, parseShellCommand, renderSelfAwarenessSnapshot };
