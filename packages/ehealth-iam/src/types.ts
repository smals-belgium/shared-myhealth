/**
 * Allows only one of the properties at a time.
 *
 * @example
 * ```ts
 * type AorB = OneOf<{ a: string, b: string }>;
 *
 * // correct
 * const a: AorB = { a: 'foo' };
 * const b: AorB = { b: 'foo' };
 *
 * // incorrect
 * const both: AorB = { a: 'foo', b: 'foo' };
 * const none: AorB = {};
 * ```
 */
export type OneOf<T> = {
  [K in keyof T]: Pick<T, K> & { [O in Exclude<keyof T, K>]?: never };
}[keyof T];

/**
 * Allows none of the properties.
 *
 * @example
 * ```ts
 * type AorB = NoneOf<{ a: string, b: string }>;
 *
 * // correct
 * const none: AorB = {};
 *
 * // incorrect
 * const both: AorB = { a: 'foo', b: 'foo' };
 * const a: AorB = { a: 'foo' };
 * const b: AorB = { b: 'foo' };
 * ```
 */
export type NoneOf<T> = { [K in keyof T]?: never };

/**
 * Allows only one of the properties at a time, or none at all.
 *
 * @example
 * ```ts
 * type AorB = NoneOrOneOf<{ a: string, b: string }>;
 *
 * // correct
 * const none: AorB = {};
 * const a: AorB = { a: 'foo' };
 * const b: AorB = { b: 'foo' };
 *
 * // incorrect
 * const both: AorB = { a: 'foo', b: 'foo' };
 * ```
 */
export type NoneOrOneOf<T> = NoneOf<T> | OneOf<T>;
