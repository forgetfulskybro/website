"use client";

import { useSyncExternalStore } from "react";

const REGULAR_AVATARS = ["/DSG/DSG Forward Smirk.png", "/DSG/DSG Forward Smile.png"];
const CHRISTMAS_AVATAR = "/DSG Christmas.png";
const subscribe = () => () => {};
let pickedAvatar: string | undefined;

function getAvatar() {
  if (!pickedAvatar) {
    pickedAvatar =
      new Date().getMonth() === 11
        ? CHRISTMAS_AVATAR
        : REGULAR_AVATARS[
            Math.floor(Math.random() * REGULAR_AVATARS.length)
          ];
  }
  return pickedAvatar;
}

export function useDSGAvatar() {
  return useSyncExternalStore(subscribe, getAvatar, () => REGULAR_AVATARS[0]);
}
