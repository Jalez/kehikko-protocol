let owner;
let current = null;
const listeners = /*#__PURE__*/ new Set();
export function pageRole() {
    return current;
}
export function observeRole(listener) {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
}
export function setPageRole(connection, role) {
    owner = connection;
    const next = role ?? null;
    if (current === next)
        return;
    current = next;
    for (const listener of listeners)
        listener();
}
export function forgetPageRole(connection) {
    if (owner !== connection)
        return;
    setPageRole(connection, null);
    owner = undefined;
}
