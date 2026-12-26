import { consumers } from "@rodkisten/uai-tokens/contract";
import type { Consumer } from "@rodkisten/uai-tokens/contract";

const key = "uai:active-consumer:v1";

export type ActiveConsumer = Consumer | "native";

export function readActiveConsumer(): ActiveConsumer {
  try {
    const value = localStorage.getItem(key);

    return consumers.includes(value as Consumer)
      ? (value as Consumer)
      : "native";
  } catch {
    return "native";
  }
}

export function writeActiveConsumer(value: ActiveConsumer) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}
