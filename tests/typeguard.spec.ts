/*
 * Runtyped Framework
 * Copyright (c) Deepkit UG, Marc J. Schmidt
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the MIT License.
 *
 * You should have received a copy of the MIT License along with this program.
 */
import { test } from 'node:test';

import { expect } from './expect/index.js';

import { Serializer, registerDefaultHandlers, registerTypeGuards } from '../index.js';
import { isReferenceInstance } from '../src/reference.js';
import { typeOf } from '../src/reflection/reflection.js';
import { clearTypeJitContainer } from '../src/reflection/type.js';
import { cast, castFunction } from '../src/serializer-facade.js';
import { Email, Identifier, MaxLength, MinLength, Positive, Reference, float, float32, int8, integer } from '../src/type-annotations.js';
import { assert, is, isStrict, isWeak, typeGuard, typeGuardStrict, typeGuardWeak } from '../src/typeguard.js';

test('primitive string', () => {
    expect(is<string>('a')).toEqual(true);
    expect(is<string>(123)).toEqual(false);
    expect(is<string>(true)).toEqual(false);
    expect(is<string>({})).toEqual(false);
});

test('primitive number', () => {
    expect(is<number>('a')).toEqual(false);
    expect(is<number>(123)).toEqual(true);
    expect(is<number>(true)).toEqual(false);
    expect(is<number>({})).toEqual(false);
});

test('primitive number integer', () => {
    expect(is<integer>('a')).toEqual(false);
    expect(is<integer>(123)).toEqual(true);
    expect(is<integer>(123.4)).toEqual(false);
    expect(is<integer>(true)).toEqual(false);
    expect(is<integer>({})).toEqual(false);
});

test('primitive number int8', () => {
    expect(is<int8>('a')).toEqual(false);
    expect(is<int8>(123)).toEqual(true);
    expect(is<int8>(123.4)).toEqual(false);
    expect(is<int8>(true)).toEqual(false);
    expect(is<int8>({})).toEqual(false);
    expect(is<int8>(127)).toEqual(true);
    expect(is<int8>(128)).toEqual(false);
    expect(is<int8>(-128)).toEqual(true);
    expect(is<int8>(-129)).toEqual(false);
    expect(is<int8>(129)).toEqual(false);
});

test('primitive number float', () => {
    expect(is<float>('a')).toEqual(false);
    expect(is<float>(123)).toEqual(true);
    expect(is<float>(123.4)).toEqual(true);
    expect(is<float>(true)).toEqual(false);
    expect(is<float>({})).toEqual(false);
});

test('primitive number float32', () => {
    expect(is<float32>('a')).toEqual(false);
    expect(is<float32>(123)).toEqual(true);
    expect(is<float32>(123.4)).toEqual(true);
    expect(is<float32>(3.40282347e38)).toEqual(true);
    //JS precision issue:
    expect(is<float32>(3.40282347e38 + 100000000000000000000000)).toEqual(false);
    expect(is<float32>(-3.40282347e38)).toEqual(true);
    expect(is<float32>(-3.40282347e38 - 100000000000000000000000)).toEqual(false);
    expect(is<float32>(true)).toEqual(false);
    expect(is<float32>({})).toEqual(false);
});

test('enum', () => {
    enum MyEnum {
        a,
        b,
        c,
    }

    expect(is<MyEnum>(0)).toEqual(true);
    expect(is<MyEnum>(1)).toEqual(true);
    expect(is<MyEnum>(2)).toEqual(true);
    expect(is<MyEnum>(3)).toEqual(false);
    expect(is<MyEnum>(undefined)).toEqual(false);
    expect(is<MyEnum>({})).toEqual(false);
    expect(is<MyEnum>(true)).toEqual(false);
});

test('enum const', () => {
    enum MyEnum {
        a,
        b,
        c,
    }

    expect(is<MyEnum>(0)).toEqual(true);
    expect(is<MyEnum>(1)).toEqual(true);
    expect(is<MyEnum>(2)).toEqual(true);
    expect(is<MyEnum>(3)).toEqual(false);
    expect(is<MyEnum>(undefined)).toEqual(false);
    expect(is<MyEnum>({})).toEqual(false);
    expect(is<MyEnum>(true)).toEqual(false);
});

test('enum string', () => {
    enum MyEnum {
        a = 'a',
        b = 'b',
        c = 'c',
    }

    expect(is<MyEnum>('a')).toEqual(true);
    expect(is<MyEnum>('b')).toEqual(true);
    expect(is<MyEnum>('c')).toEqual(true);
    expect(is<MyEnum>(0)).toEqual(false);
    expect(is<MyEnum>(1)).toEqual(false);
    expect(is<MyEnum>(2)).toEqual(false);
    expect(is<MyEnum>(3)).toEqual(false);
    expect(is<MyEnum>(undefined)).toEqual(false);
    expect(is<MyEnum>({})).toEqual(false);
    expect(is<MyEnum>(true)).toEqual(false);
});

test('array string', () => {
    expect(is<string[]>([])).toEqual(true);
    expect(is<string[]>(['a'])).toEqual(true);
    expect(is<string[]>(['a', 'b'])).toEqual(true);
    expect(is<string[]>([1])).toEqual(false);
    expect(is<string[]>([1, 2])).toEqual(false);
    expect(is<string[]>(['a', 2])).toEqual(false);
});

test('tuple', () => {
    expect(is<[string]>(['a'])).toEqual(true);
    expect(is<[string]>([2])).toEqual(false);
    expect(is<[string, string]>(['a', 'b'])).toEqual(true);
    expect(is<[string, string]>(['a'])).toEqual(false);
    expect(is<[string, number]>(['a', 3])).toEqual(true);
    expect(is<[string, number]>(['a', undefined])).toEqual(false);
    expect(is<[string, ...number[]]>(['a', 3])).toEqual(true);
    expect(is<[string, ...number[]]>(['a', 3, 4])).toEqual(true);
    expect(is<[string, ...number[]]>(['a', 3, 4, 5])).toEqual(true);
    expect(is<[string, ...number[]]>([3, 3, 4, 5])).toEqual(false);
});

test('set', () => {
    expect(is<Set<string>>(new Set(['a']))).toEqual(true);
    expect(is<Set<string>>(new Set(['a', 'b']))).toEqual(true);
    expect(is<Set<string>>(new Set(['a', 2]))).toEqual(false);
    expect(is<Set<string>>(new Set([2, 3]))).toEqual(false);
    expect(is<Set<string>>([2, 3])).toEqual(false);
});

test('map', () => {
    expect(is<Map<string, number>>(new Map([['a', 1]]))).toEqual(true);
    expect(
        is<Map<string, number>>(
            new Map([
                ['a', 1],
                ['b', 2],
            ]),
        ),
    ).toEqual(true);
    expect(
        is<Map<string, number>>(
            new Map<any, any>([
                ['a', 1],
                ['b', 'b'],
            ]),
        ),
    ).toEqual(false);
    expect(is<Map<string, number>>(new Map<any, any>([[2, 1]]))).toEqual(false);
});

test('literal', () => {
    expect(is<1>(1)).toEqual(true);
    expect(is<1>(2)).toEqual(false);
    expect(is<'abc'>('abc')).toEqual(true);
    expect(is<'abc'>('ab')).toEqual(false);
    expect(is<false>(false)).toEqual(true);
    expect(is<false>(true)).toEqual(false);
    expect(is<true>(true)).toEqual(true);
    expect(is<true>(false)).toEqual(false);
});

test('any', () => {
    expect(is<any>(['a'])).toEqual(true);
    expect(is<any>([1])).toEqual(true);
    expect(is<any>([true])).toEqual(true);
    expect(is<any>([false])).toEqual(true);
    expect(is<any>([undefined])).toEqual(true);
    expect(is<any>([null])).toEqual(true);
    expect(is<any>([{}])).toEqual(true);
    expect(is<any>([])).toEqual(true);

    expect(is<any>('a')).toEqual(true);
    expect(is<any>(1)).toEqual(true);
    expect(is<any>(true)).toEqual(true);
    expect(is<any>(false)).toEqual(true);
    expect(is<any>(undefined)).toEqual(true);
    expect(is<any>(null)).toEqual(true);
    expect(is<any>({})).toEqual(true);
    expect(is<any>([])).toEqual(true);
});

test('array any', () => {
    expect(is<any[]>(['a'])).toEqual(true);
    expect(is<any[]>([1])).toEqual(true);
    expect(is<any[]>([true])).toEqual(true);
    expect(is<any[]>([false])).toEqual(true);
    expect(is<any[]>([undefined])).toEqual(true);
    expect(is<any[]>([null])).toEqual(true);
    expect(is<any[]>([{}])).toEqual(true);
    expect(is<any[]>([])).toEqual(true);
    expect(is<Array<any>>([])).toEqual(true);
    expect(is<Array<any>>(['a'])).toEqual(true);

    expect(is<any[]>(null)).toEqual(false);
    expect(is<any[]>(undefined)).toEqual(false);
    expect(is<any[]>(1)).toEqual(false);
    expect(is<any[]>(true)).toEqual(false);
    expect(is<any[]>({})).toEqual(false);

    expect(is<any[]>({ length: 1 })).toEqual(false);
    expect(is<any[]>({ length: 0 })).toEqual(false);
    expect(is<any[]>({ length: null })).toEqual(false);
    expect(is<any[]>({ length: undefined })).toEqual(false);
});

test('union', () => {
    expect(is<string | number>(1)).toEqual(true);
    expect(is<string | number>('abc')).toEqual(true);
    expect(is<string | number>(false)).toEqual(false);
});

test('deep union', () => {
    expect(is<string | (number | bigint)[]>(1)).toEqual(false);
    expect(is<string | (number | bigint)[]>('1')).toEqual(true);
    expect(is<string | (number | bigint)[]>([1])).toEqual(true);
    expect(is<string | (number | bigint)[]>([1n])).toEqual(true);
    expect(is<string | (number | bigint)[]>(['1'])).toEqual(false);
});

test('object literal', () => {
    expect(is<{ a: string }>({ a: 'abc' })).toEqual(true);
    expect(is<{ a: string }>({ a: 123 })).toEqual(false);
    expect(is<{ a: string }>({})).toEqual(false);
    expect(is<{ a?: string }>({})).toEqual(true);
    expect(is<{ a?: string }>({ a: 'abc' })).toEqual(true);
    expect(is<{ a?: string }>({ a: 123 })).toEqual(false);
    expect(is<{ a: string; b: number }>({ a: 'a', b: 12 })).toEqual(true);
    expect(is<{ a: string; b: number }>({ a: 'a', b: 'asd' })).toEqual(false);
});

test('function', () => {
    expect(is<(a: string) => void>((a: string): void => undefined)).toEqual(true);
    expect(is<(a: string) => void>((a: string): string => 'asd')).toEqual(false);
    expect(is<(a: string) => void>((a: string): number => 2)).toEqual(false);
    expect(is<(a: string) => void>((a: string): any => 2)).toEqual(true);
    expect(is<(a: string) => void>((a: any): number => 2)).toEqual(false);
    expect(is<Function>((a: any): number => 2)).toEqual(true);
});

test('class', () => {
    class A {
        a!: string;
    }

    class A2 {
        a?: string;
    }

    class A3 {
        a!: string;
        b!: number;
    }

    expect(is<A>({ a: 'abc' })).toEqual(true);
    expect(is<A>({ a: 123 })).toEqual(false);
    expect(is<A>({})).toEqual(false);
    expect(is<A2>({})).toEqual(true);
    expect(is<A2>({ a: 'abc' })).toEqual(true);
    expect(is<A2>({ a: 123 })).toEqual(false);
    expect(is<A3>({ a: 'a', b: 12 })).toEqual(true);
    expect(is<A3>({ a: 'a', b: 'asd' })).toEqual(false);
});

test('index signature', () => {
    expect(is<{ [name: string]: string }>({})).toEqual(true);
    expect(is<{ [name: string]: string }>({ a: 'abc' })).toEqual(true);
    expect(is<{ [name: string]: string }>({ a: 123 })).toEqual(false);

    expect(is<{ [name: number]: string }>({ 1: 'abc' })).toEqual(true);
    expect(is<{ [name: number]: string }>({ 1: 123 })).toEqual(false);
    expect(is<{ [name: number]: string }>({ a: 'abc' })).toEqual(false);
});

test('object literal methods', () => {
    expect(is<{ m: () => void }>({ m: (): void => undefined })).toEqual(true);
    expect(is<{ m: () => void }>({ m: false })).toEqual(false);
    expect(is<{ m: (name: string) => void }>({ m: () => undefined })).toEqual(true); //`() => undefined` has no types, so no __type emitted. Means return=any
    expect(is<{ m: (name: string) => void }>({ m: (name: string): void => undefined })).toEqual(true);
    expect(is<{ m: (name: string) => string }>({ m: (name: string): string => 'asd' })).toEqual(true);
    expect(is<{ m: (name: string) => string }>({ m: (name: string) => 'asd' })).toEqual(true);
    expect(is<{ m: (name: string) => string }>({ m: (name: number): string => 'asd' })).toEqual(false);
    expect(is<{ m: (name: string) => string }>({ m: (name: string): number => 2 })).toEqual(false);
    expect(is<{ m: (name: string) => any }>({ m: (name: string): number => 2 })).toEqual(true);
    expect(is<{ m: (name: any) => number }>({ m: (name: string): number => 2 })).toEqual(true);
});

test('multiple index signature', () => {
    expect(is<{ [name: string]: string | number; [name: number]: string }>({})).toEqual(true);
    expect(is<{ [name: string]: string | number; [name: number]: number }>({ a: 'abc' })).toEqual(true);
    expect(is<{ [name: string]: string | number; [name: number]: number }>({ a: 123 })).toEqual(true);
    expect(is<{ [name: string]: string | number; [name: number]: number }>({ 1: 123 })).toEqual(true);
    expect(is<{ [name: string]: string | number; [name: number]: number }>({ 1: 'abc' })).toEqual(false);
});

test('brands', () => {
    expect(is<number & Identifier>(2)).toEqual(true);
    expect(is<number & Identifier>('2')).toEqual(false);
});

test('generic interface', () => {
    interface List<T> {
        items: T[];
    }

    expect(is<List<number>>({ items: [1] })).toEqual(true);
    expect(is<List<string>>({ items: [1] })).toEqual(false);
    expect(is<List<string>>({ items: null })).toEqual(false);
    expect(is<List<string>>({ items: ['abc'] })).toEqual(true);
});

test('generic alias', () => {
    type List<T> = T[];

    expect(is<List<number>>([1])).toEqual(true);
    expect(is<List<string>>([1])).toEqual(false);
    expect(is<List<string>>(null)).toEqual(false);
    expect(is<List<string>>(['abc'])).toEqual(true);
});

test('index signature ', () => {
    interface BagOfNumbers {
        [name: string]: number;
    }

    interface BagOfStrings {
        [name: string]: string;
    }

    expect(is<BagOfNumbers>({ a: 1 })).toEqual(true);
    expect(is<BagOfNumbers>({ a: 1, b: 2 })).toEqual(true);
    expect(is<BagOfNumbers>({ a: 'b' })).toEqual(false);
    expect(is<BagOfNumbers>({ a: 'b', b: 'c' })).toEqual(false);

    expect(is<BagOfStrings>({ a: 1 })).toEqual(false);
    expect(is<BagOfStrings>({ a: 1, b: 2 })).toEqual(false);
    expect(is<BagOfStrings>({ a: 'b' })).toEqual(true);
    expect(is<BagOfStrings>({ a: 'b', b: 'c' })).toEqual(true);
});

test('reference', () => {
    class Image {
        id: number = 0;
    }

    class User {
        image?: Image & Reference;
    }

    expect(is<Image>({})).toEqual(false);
    expect(is<Image>({ id: 0 })).toEqual(true);

    expect(is<User>({})).toEqual(true);
    expect(is<User>({ image: undefined })).toEqual(true);
    expect(is<User>({ image: null })).toEqual(true);
    expect(is<User>({ image: { id: 1 } })).toEqual(true);
    expect(is<User>({ image: { id: false } })).toEqual(false);
    expect(is<User>({ image: false })).toEqual(false);
    expect(is<User>({ image: {} })).toEqual(false);
});

test('template literal', () => {
    expect(is<`abc`>('abc')).toBe(true);
    expect(is<`abc`>('abce')).toBe(false);

    expect(is<`ab${string}`>('abc')).toBe(true);
    expect(is<`ab${string}`>('ab3')).toBe(true);

    type a = 'ab3' extends `ab${string}` ? true : false;
    type a2 = 'ab' extends `ab${string}` ? true : false;
    type a3 = 'a' extends `ab${string}` ? true : false;

    expect(is<`ab${string}`>('ab3')).toBe(true);
    expect(is<`ab${string}`>('ab')).toBe(true);
    expect(is<`ab${string}`>('a')).toBe(false);

    type b = 'ab3' extends `ab${number}` ? true : false;
    type b2 = 'ab' extends `ab${number}` ? true : false;
    type b3 = 'a' extends `ab${number}` ? true : false;
    type b4 = 'abc' extends `ab${number}` ? true : false;

    expect(is<`ab${number}`>('ab3')).toBe(true);
    expect(is<`ab${number}`>('ab')).toBe(false);
    expect(is<`ab${number}`>('a')).toBe(false);
    expect(is<`ab${number}`>('abc')).toBe(false);
});

test('union template literal', () => {
    expect(is<`abc${number}` | number>('abc2')).toBe(true);
    expect(is<`abc${number}` | number>(23)).toBe(true);
    expect(is<`abc${number}` | number>('abcd')).toBe(false);
    expect(is<`abc${number}` | number>('abc')).toBe(false);
});

test('class with literal and default', () => {
    class ConnectionOptions {
        readConcernLevel: 'local' = 'local';
    }

    expect(is<ConnectionOptions>({ readConcernLevel: 'local' })).toBe(true);
    expect(is<ConnectionOptions>({ readConcernLevel: 'local2' })).toBe(false);
});

test('union literal', () => {
    class ConnectionOptions {
        readConcernLevel: 'local' | 'majority' | 'linearizable' | 'available' = 'majority';
    }

    expect(is<ConnectionOptions>({ readConcernLevel: 'majority' })).toBe(true);
    expect(is<ConnectionOptions>({ readConcernLevel: 'majority2' })).toBe(false);
});

test('union classes with generic', () => {
    class Group {
        id: number & Identifier = 0;
        second: string = '';
    }

    class User {
        id: number = 0;
        groups: (Group & Reference)[] = [];
    }

    const serializer = new Serializer();
    registerDefaultHandlers(serializer);
    registerTypeGuards(serializer);

    const newGroup = cast<Group>({ id: 1, second: 'a' });

    const a = cast<User>(
        {
            id: 1,
            groups: [newGroup],
        },
        undefined,
        serializer,
    );

    expect(a.groups[0]).toBeInstanceOf(Group);
    expect(isReferenceInstance(a.groups[0])).toBe(false);

    const b = cast<User>(
        {
            id: 1,
            groups: [1],
        },
        undefined,
        serializer,
    );

    expect(b.groups[0]).toBeInstanceOf(Group);
    expect(isReferenceInstance(b.groups[0])).toBe(true);
    if (isReferenceInstance(b.groups[0])) {
        //do something with this instance and fully load it
    }
});

// ============================================================================
// Strict Type Guards (reject unknown keys)
// ============================================================================

test('isStrict object literal', () => {
    // Exact match - should pass
    expect(isStrict<{ a: string }>({ a: 'abc' })).toEqual(true);
    expect(isStrict<{ a: string; b: number }>({ a: 'abc', b: 123 })).toEqual(true);

    // Unknown key - should fail
    expect(isStrict<{ a: string }>({ a: 'abc', x: 1 })).toEqual(false);
    expect(isStrict<{ a: string }>({ a: 'abc', extra: 'key' })).toEqual(false);
    expect(isStrict<{ a: string; b: number }>({ a: 'abc', b: 123, c: true })).toEqual(false);

    // Wrong type - should fail
    expect(isStrict<{ a: string }>({ a: 123 })).toEqual(false);

    // Missing required key - should fail
    expect(isStrict<{ a: string }>({})).toEqual(false);

    // Optional key - should pass when missing
    expect(isStrict<{ a?: string }>({})).toEqual(true);
    expect(isStrict<{ a?: string }>({ a: 'abc' })).toEqual(true);
    expect(isStrict<{ a?: string }>({ a: 'abc', x: 1 })).toEqual(false);
});

test('isStrict class', () => {
    class User {
        name!: string;
        age!: number;
    }

    // Exact match - should pass
    expect(isStrict<User>({ name: 'John', age: 30 })).toEqual(true);

    // Unknown key - should fail
    expect(isStrict<User>({ name: 'John', age: 30, extra: 'data' })).toEqual(false);
    expect(isStrict<User>({ name: 'John', age: 30, x: 1 })).toEqual(false);

    // Wrong type - should fail
    expect(isStrict<User>({ name: 'John', age: 'thirty' })).toEqual(false);

    // Missing required key - should fail
    expect(isStrict<User>({ name: 'John' })).toEqual(false);
});

test('isStrict with optional properties', () => {
    class Config {
        host!: string;
        port?: number;
    }

    // All properties present - should pass
    expect(isStrict<Config>({ host: 'localhost', port: 8080 })).toEqual(true);

    // Optional property missing - should pass
    expect(isStrict<Config>({ host: 'localhost' })).toEqual(true);

    // Unknown key - should fail
    expect(isStrict<Config>({ host: 'localhost', extra: true })).toEqual(false);
    expect(isStrict<Config>({ host: 'localhost', port: 8080, extra: true })).toEqual(false);
});

test('isStrict nested objects', () => {
    interface Address {
        city: string;
        zip: string;
    }

    interface Person {
        name: string;
        address: Address;
    }

    // Exact match - should pass
    expect(isStrict<Person>({ name: 'John', address: { city: 'NYC', zip: '10001' } })).toEqual(true);

    // Unknown key at top level - should fail
    expect(isStrict<Person>({ name: 'John', address: { city: 'NYC', zip: '10001' }, extra: 1 })).toEqual(false);

    // Unknown key in nested object - should fail
    expect(isStrict<Person>({ name: 'John', address: { city: 'NYC', zip: '10001', extra: 1 } })).toEqual(false);
});

// Guards check each object level in a helper function where they can, and
// inline the check where they cannot (e.g. optional members, for strict guards).
// These shapes mix both within one guard.
test('typeGuard and typeGuardStrict on mixed nested shapes', () => {
    interface Leaf {
        id: number;
        note?: string;
    }

    interface Mid {
        leaf: Leaf;
        tag: string;
    }

    interface Root {
        mid: Mid;
        flag: boolean;
    }

    const valid: Root = { mid: { leaf: { id: 1 }, tag: 't' }, flag: true };

    const isRoot = typeGuard<Root>();
    const isRootStrict = typeGuardStrict<Root>();

    expect(isRoot(valid)).toEqual(true);
    expect(isRootStrict(valid)).toEqual(true);
    expect(isRootStrict({ ...valid, mid: { ...valid.mid, leaf: { id: 1, note: 'n' } } })).toEqual(true);

    // Unknown keys at each level
    expect(isRoot({ ...valid, extra: 1 })).toEqual(true);
    expect(isRootStrict({ ...valid, extra: 1 })).toEqual(false);
    expect(isRootStrict({ ...valid, mid: { ...valid.mid, extra: 1 } })).toEqual(false);
    expect(isRootStrict({ ...valid, mid: { ...valid.mid, leaf: { id: 1, extra: 1 } } })).toEqual(false);

    // Wrong types and missing or null objects at each level
    for (const guard of [isRoot, isRootStrict]) {
        expect(guard(null)).toEqual(false);
        expect(guard({ ...valid, mid: null })).toEqual(false);
        expect(guard({ ...valid, mid: { ...valid.mid, leaf: null } })).toEqual(false);
        expect(guard({ ...valid, mid: { ...valid.mid, leaf: { id: 'x' } } })).toEqual(false);
        expect(guard({ ...valid, mid: { ...valid.mid, leaf: { id: NaN } } })).toEqual(false);
        expect(guard({ ...valid, mid: { tag: 't' } })).toEqual(false);
        expect(guard({ ...valid, flag: 'yes' })).toEqual(false);
    }
});

test('typeGuard and typeGuardStrict on discriminated unions never throw', () => {
    type Either = { kind: 'a'; a: number } | { kind: 'b'; b: string };
    type EitherOpt = { kind: 'a'; a?: number } | { kind: 'b'; b: string };

    interface Root {
        either: Either;
        flag: boolean;
    }

    interface Nested {
        inner: { either: Either; opt: EitherOpt };
        flag: boolean;
    }

    const bad = [null, undefined, 1, 'x', true];

    const guards = [typeGuard<Root>(), typeGuardStrict<Root>()];
    for (const guard of guards) {
        expect(guard({ either: { kind: 'a', a: 1 }, flag: true })).toEqual(true);
        expect(guard({ either: { kind: 'b', b: 'x' }, flag: true })).toEqual(true);
        expect(guard({ either: { kind: 'a', b: 'x' }, flag: true })).toEqual(false);
        expect(guard({ either: { kind: 'c' }, flag: true })).toEqual(false);
        expect(guard({ either: {}, flag: true })).toEqual(false);
        for (const v of bad) {
            expect(guard(v)).toEqual(false);
            expect(guard({ either: v, flag: true })).toEqual(false);
        }
    }

    const nestedGuards = [typeGuard<Nested>(), typeGuardStrict<Nested>()];
    const valid: Nested = { inner: { either: { kind: 'a', a: 1 }, opt: { kind: 'a' } }, flag: true };
    for (const guard of nestedGuards) {
        expect(guard(valid)).toEqual(true);
        expect(guard({ ...valid, inner: { ...valid.inner, opt: { kind: 'b', b: 'x' } } })).toEqual(true);
        expect(guard({ ...valid, inner: { ...valid.inner, opt: { kind: 'b' } } })).toEqual(false);
        for (const v of bad) {
            expect(guard(v)).toEqual(false);
            expect(guard({ ...valid, inner: v })).toEqual(false);
            expect(guard({ ...valid, inner: { ...valid.inner, either: v } })).toEqual(false);
            expect(guard({ ...valid, inner: { ...valid.inner, opt: v } })).toEqual(false);
        }
    }

    // Top-level union, and error-collecting validation
    for (const guard of [typeGuard<Either>(), typeGuardStrict<Either>()]) {
        expect(guard({ kind: 'b', b: 'x' })).toEqual(true);
        for (const v of bad) expect(guard(v)).toEqual(false);
    }
    expect(() => assert<Root>({ either: null, flag: true })).toThrow();
    expect(() => assert<Root>(null)).toThrow();
});

// Object guards at the top of a guard function check their members with
// early returns, nested required objects included. These shapes mix that
// with members that are checked on the other paths.
test('typeGuard and typeGuardStrict with early-return object checks', () => {
    interface Tree {
        label: string & MinLength<2>;
        children: Tree[];
    }

    interface Doc {
        title: string & MinLength<3>;
        count: number & Positive;
        when: Date;
        tags: string[];
        meta: { a: any; b: { c: number } };
        extra?: { d: string };
        maybe: { e: boolean } | null;
        tree: Tree;
        run(): void;
    }

    const valid = (): Doc => ({
        title: 'abc',
        count: 2,
        when: new Date(0),
        tags: ['x'],
        meta: { a: 1, b: { c: 1 } },
        maybe: null,
        tree: { label: 'ab', children: [{ label: 'cd', children: [] }] },
        run() {},
    });

    const isDoc = typeGuard<Doc>();
    const isDocStrict = typeGuardStrict<Doc>();

    expect(isDoc(valid())).toEqual(true);
    expect(isDoc({ ...valid(), extra: { d: 'x' }, maybe: { e: true } })).toEqual(true);
    expect(isDocStrict(valid())).toEqual(true);
    expect(isDoc({ ...valid(), other: 1 })).toEqual(true);
    expect(isDocStrict({ ...valid(), other: 1 })).toEqual(false);
    expect(isDocStrict({ ...valid(), meta: { a: 1, b: { c: 1, other: 1 } } })).toEqual(false);

    const invalid: unknown[] = [
        null,
        undefined,
        'doc',
        [],
        { ...valid(), title: 'ab' },
        { ...valid(), count: -1 },
        { ...valid(), count: NaN },
        { ...valid(), when: '1970-01-01' },
        { ...valid(), tags: [1] },
        { ...valid(), meta: null },
        { ...valid(), meta: { a: 1, b: null } },
        { ...valid(), meta: { a: 1, b: { c: 'x' } } },
        { ...valid(), extra: { d: 1 } },
        { ...valid(), maybe: { e: 'x' } },
        { ...valid(), tree: { label: 'a', children: [] } },
        { ...valid(), tree: { label: 'ab', children: [{ label: 'c', children: [] }] } },
        { ...valid(), tree: null },
        { ...valid(), run: 1 },
    ];
    for (const value of invalid) {
        expect(isDoc(value)).toEqual(false);
        expect(isDocStrict(value)).toEqual(false);
    }
});

test('isStrict vs is comparison', () => {
    interface Model {
        name: string;
    }

    const exact = { name: 'test' };
    const withExtra = { name: 'test', extra: 123 };

    // is() allows extra keys
    expect(is<Model>(exact)).toEqual(true);
    expect(is<Model>(withExtra)).toEqual(true);

    // isStrict() rejects extra keys
    expect(isStrict<Model>(exact)).toEqual(true);
    expect(isStrict<Model>(withExtra)).toEqual(false);
});

test('typeGuardStrict precompiled', () => {
    interface User {
        id: number;
        name: string;
    }

    const isUserStrict = typeGuardStrict<User>();

    // Exact match - should pass
    expect(isUserStrict({ id: 1, name: 'John' })).toEqual(true);

    // Unknown key - should fail
    expect(isUserStrict({ id: 1, name: 'John', extra: true })).toEqual(false);

    // Wrong type - should fail
    expect(isUserStrict({ id: '1', name: 'John' })).toEqual(false);

    // Missing key - should fail
    expect(isUserStrict({ id: 1 })).toEqual(false);
});

test('isStrict arrays', () => {
    // Arrays should work normally
    expect(isStrict<string[]>(['a', 'b'])).toEqual(true);
    expect(isStrict<number[]>([1, 2, 3])).toEqual(true);

    interface Item {
        id: number;
    }

    // Array of objects with strict checking
    expect(isStrict<Item[]>([{ id: 1 }, { id: 2 }])).toEqual(true);
    expect(isStrict<Item[]>([{ id: 1, extra: 1 }])).toEqual(false);
});

test('isStrict primitives', () => {
    // Primitives should work normally (no extra keys possible)
    expect(isStrict<string>('hello')).toEqual(true);
    expect(isStrict<number>(123)).toEqual(true);
    expect(isStrict<boolean>(true)).toEqual(true);
    expect(isStrict<null>(null)).toEqual(true);
});

// ============================================================================
// isWeak tests (maximum performance, no NaN checks)
// ============================================================================

test('isWeak accepts NaN while is rejects it', () => {
    // This is the key difference between isWeak and is
    expect(is<number>(NaN)).toEqual(false); // Regular is() rejects NaN
    expect(isWeak<number>(NaN)).toEqual(true); // Weak mode accepts NaN

    // Object with NaN property
    interface Point {
        x: number;
        y: number;
    }
    expect(is<Point>({ x: 1, y: NaN })).toEqual(false); // Rejects NaN
    expect(isWeak<Point>({ x: 1, y: NaN })).toEqual(true); // Accepts NaN
});

test('isWeak basic type checking', () => {
    // Still checks types correctly
    expect(isWeak<string>('hello')).toEqual(true);
    expect(isWeak<string>(123)).toEqual(false);
    expect(isWeak<number>(123)).toEqual(true);
    expect(isWeak<number>('hello')).toEqual(false);
    expect(isWeak<boolean>(true)).toEqual(true);
    expect(isWeak<boolean>('true')).toEqual(false);
});

test('isWeak objects', () => {
    interface User {
        id: number;
        name: string;
    }

    // Valid objects pass
    expect(isWeak<User>({ id: 1, name: 'John' })).toEqual(true);

    // Wrong types fail
    expect(isWeak<User>({ id: '1', name: 'John' })).toEqual(false);

    // Extra keys allowed (like is(), unlike isStrict())
    expect(isWeak<User>({ id: 1, name: 'John', extra: 'value' })).toEqual(true);
});

test('isWeak arrays', () => {
    expect(isWeak<number[]>([1, 2, 3])).toEqual(true);
    expect(isWeak<number[]>(['a', 'b'])).toEqual(false);

    // Arrays with NaN pass in weak mode
    expect(isWeak<number[]>([1, NaN, 3])).toEqual(true);
    expect(is<number[]>([1, NaN, 3])).toEqual(false);
});

test('typeGuardWeak precompiled', () => {
    interface Item {
        value: number;
    }

    const isItemWeak = typeGuardWeak<Item>();

    expect(isItemWeak({ value: 123 })).toEqual(true);
    expect(isItemWeak({ value: NaN })).toEqual(true); // NaN passes
    expect(isItemWeak({ value: 'string' })).toEqual(false);
});

test('isWeak nested objects', () => {
    interface Nested {
        inner: {
            count: number;
        };
    }

    expect(isWeak<Nested>({ inner: { count: 5 } })).toEqual(true);
    expect(isWeak<Nested>({ inner: { count: NaN } })).toEqual(true); // NaN passes
    expect(is<Nested>({ inner: { count: NaN } })).toEqual(false); // is() rejects
});

test('precompiled type guards honour validation annotations', () => {
    // Regression: validator annotations used to make every typeGuard*()
    // builder generate invalid JavaScript (`{}.errors.push(...)`).
    interface Constrained {
        name: string & MinLength<3> & MaxLength<10>;
        count: number & Positive;
        email: Email;
    }

    const valid = { name: 'Alice', count: 3, email: 'alice@example.com' };
    const invalid: Record<string, unknown>[] = [
        { ...valid, name: 'Al' },
        { ...valid, name: 'Alice Alice Alice' },
        { ...valid, count: -1 },
        { ...valid, email: 'not-an-email' },
    ];

    for (const guard of [typeGuard<Constrained>(), typeGuardStrict<Constrained>(), typeGuardWeak<Constrained>()]) {
        expect(guard(valid)).toEqual(true);
        for (const value of invalid) {
            expect(guard(value)).toEqual(false);
            expect(is<Constrained>(value)).toEqual(false);
        }
    }
});

test('precompiled guards with nested arrays and records stop early but stay exact', () => {
    // These types take the non-pure object path: their array and record
    // members need loops, which only run once the earlier members passed.
    interface Nested {
        id: number;
        tags: string[];
        scores: Record<string, number>;
        anything: any;
        maybe: string | undefined;
        optionalList?: number[];
        last: string;
    }

    const valid: Nested = { id: 1, tags: ['a', 'b'], scores: { x: 1 }, anything: null, maybe: undefined, last: 'z' };
    const guards = [typeGuard<Nested>(), (v: unknown) => is<Nested>(v)];

    for (const guard of guards) {
        expect(guard(valid)).toEqual(true);
        expect(guard({ ...valid, optionalList: [1, 2] })).toEqual(true);
        expect(guard({ ...valid, optionalList: [1, 'x'] })).toEqual(false);
        expect(guard({ ...valid, tags: ['a', 1, 'b'] })).toEqual(false);
        expect(guard({ ...valid, tags: 'a' })).toEqual(false);
        expect(guard({ ...valid, scores: { x: 1, y: 'no' } })).toEqual(false);
        expect(guard({ ...valid, scores: null })).toEqual(false);
        expect(guard({ ...valid, id: 'x' })).toEqual(false);
        expect(guard({ ...valid, last: 1 })).toEqual(false);

    }
});

test('precompiled guards check records with named properties', () => {
    interface Mixed {
        name: string;
        [key: string]: string | number;
    }

    const guard = typeGuard<Mixed>();
    expect(guard({ name: 'a', x: 1, y: 'b' })).toEqual(true);
    expect(guard({ name: 'a', x: true })).toEqual(false);
    expect(guard({ name: 1, x: 1 })).toEqual(false);
});

test('assert() keeps honouring validators across repeated calls', () => {
    // assert() caches whether a type carries validators on its JIT container;
    // the cached answer must match the uncached one on every call.
    interface Constrained {
        name: string & MinLength<3>;
        nested: { count: number & Positive };
    }
    interface Plain {
        name: string;
        nested: { count: number };
    }

    const castConstrained = castFunction<Constrained>();
    const castPlain = castFunction<Plain>();

    for (let i = 0; i < 3; i++) {
        expect(() => assert<Constrained>({ name: 'Alice', nested: { count: 1 } })).not.toThrow();
        expect(() => assert<Constrained>({ name: 'Al', nested: { count: 1 } })).toThrow();
        expect(() => assert<Constrained>({ name: 'Alice', nested: { count: -1 } })).toThrow();
        expect(() => castConstrained({ name: 'Al', nested: { count: 1 } })).toThrow();
        expect(castConstrained({ name: 'Alice', nested: { count: 1 } })).toEqual({ name: 'Alice', nested: { count: 1 } });

        expect(() => assert<Plain>({ name: 'Al', nested: { count: -1 } })).not.toThrow();
        expect(() => assert<Plain>({ name: 1, nested: { count: -1 } })).toThrow();
        expect(castPlain({ name: 'Al', nested: { count: -1 }, extra: true })).toEqual({ name: 'Al', nested: { count: -1 } });
    }

    clearTypeJitContainer(typeOf<Constrained>());
    expect(() => assert<Constrained>({ name: 'Al', nested: { count: 1 } })).toThrow();
});
