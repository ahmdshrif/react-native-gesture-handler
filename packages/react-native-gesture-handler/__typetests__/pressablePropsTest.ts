/* eslint-disable @typescript-eslint/no-unused-vars */
import type {
  LegacyPressableProps,
  PressableProps,
} from '../src/components/Pressable/PressableProps';

// Instantiate with a conditional type that resolves to `true` — a `false`
// result fails type-checking at the use site.
type StaticAssert<T extends true> = T;

// Under `exactOptionalPropertyTypes`, `Required<T>` keeps `undefined` only for
// members declared `?: X | undefined`. This yields the keys that refuse an
// explicitly passed `undefined`.
type KeysRejectingUndefined<T> = {
  [K in keyof T]-?: undefined extends Required<T>[K] ? never : K;
}[keyof T];

// Every optional prop must accept an explicit `undefined`, as React Native's
// own `Pressable` props do, so wrappers can forward their optional props.
type PressablePropsAcceptUndefined = StaticAssert<
  [KeysRejectingUndefined<PressableProps>] extends [never] ? true : false
>;
type LegacyPressablePropsAcceptUndefined = StaticAssert<
  [KeysRejectingUndefined<LegacyPressableProps>] extends [never] ? true : false
>;

declare const maybeDisabled: boolean | undefined;
declare const maybeOnLongPress: (() => void) | undefined;

const forwardedProps: PressableProps = {
  disabled: maybeDisabled,
  onLongPress: maybeOnLongPress,
};

// `null` stays accepted where it was before.
const nullProps: PressableProps = {
  disabled: null,
  onPress: null,
  hitSlop: null,
};
