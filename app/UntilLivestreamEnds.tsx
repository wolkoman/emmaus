"use client";

import { LIVESTREAM, LIVESTREAM_ENDS_AFTER } from "@/app/carlo/livestream";
import { ReactNode, useEffect, useState } from "react";

/** Shows `during` until the livestream is over (or `until`); checked in the browser because the homepage is cached for hours. */
export function UntilLivestreamEnds(props: {
  during: ReactNode;
  after: ReactNode;
  until?: string;
}) {
  const [ended, setEnded] = useState(false);
  useEffect(() => {
    const end = props.until
      ? Date.parse(props.until)
      : Date.parse(LIVESTREAM.start) + LIVESTREAM_ENDS_AFTER;
    setEnded(Date.now() > end);
  }, [props.until]);
  return ended ? props.after : props.during;
}
