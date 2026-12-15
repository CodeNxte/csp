"use client";

import { useEffect, useRef, type RefObject } from "react";

/**
 * Latest-value ref. Assigns inside an effect (not during render) so the
 * react-hooks/refs compiler rule stays satisfied while event handlers and
 * engine callbacks always observe the freshest value.
 */
export function useLatest<T>(value: T): RefObject<T> {
  const ref = useRef(value);
  useEffect(() => {
    ref.current = value;
  });
  return ref as RefObject<T>;
}
