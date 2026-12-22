import { useState } from "react";

declare const ready: boolean;
declare function save(options: { prompt: boolean }): Promise<void>;

export function useRemove() {
  const [state, setState] = useState({ alert: false });
  const remove = async () => {
    const sure = ready ? confirm("Delete?") : false;
    const again = ready
      ? await Promise.resolve(confirm("Really?"))
      : (await save({ prompt: true }), prompt("Why?") === "yes") || !confirm("Keep it?");
    if (sure && again) alert("Deleted");
    else alert("Kept");
    setState({ alert: true });
    return state;
  };
  return remove;
}
