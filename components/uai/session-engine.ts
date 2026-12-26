export interface EditorSnapshot<State> {
  themeState: State;
  themeCheckpoint: State | null;
  history: Array<{
    state: State;
    timestamp: number;
  }>;
  future: Array<{
    state: State;
    timestamp: number;
  }>;
}

export function snapshotEditor<State>(state: EditorSnapshot<State>): EditorSnapshot<State> {
  return structuredClone({
    themeState: state.themeState,
    themeCheckpoint: state.themeCheckpoint,
    history: state.history,
    future: state.future,
  });
}

export function freshSnapshot<State>(state: State): EditorSnapshot<State> {
  return snapshotEditor({
    themeState: state,
    themeCheckpoint: state,
    history: [],
    future: [],
  });
}

export class SessionEngine<Key, State> {
  private native?: EditorSnapshot<State>;

  private active?: Key;

  private readonly sessions = new Map<Key, EditorSnapshot<State>>();

  private revision = 0;

  get current() {
    return this.active;
  }

  get generation() {
    return this.revision;
  }

  get nativeSnapshot() {
    return this.native ? snapshotEditor(this.native) : undefined;
  }

  enter(key: Key, current: EditorSnapshot<State>, initial: State): EditorSnapshot<State> {
    if (this.active === undefined) {
      this.native = snapshotEditor(current);
    } else {
      this.capture(current);
    }

    this.active = key;
    this.revision++;

    return snapshotEditor(this.sessions.get(key) ?? freshSnapshot(initial));
  }

  capture(current: EditorSnapshot<State>, invalidate = true) {
    if (this.active === undefined) return;

    this.sessions.set(this.active, snapshotEditor(current));

    if (invalidate) this.revision++;
  }

  replace(state: State): EditorSnapshot<State> {
    if (this.active === undefined) {
      throw new Error("No active session");
    }

    const snapshot = freshSnapshot(state);

    this.sessions.set(this.active, snapshotEditor(snapshot));

    this.revision++;

    return snapshot;
  }

  leave(current: EditorSnapshot<State>): EditorSnapshot<State> | undefined {
    if (this.active === undefined) return;

    this.capture(current);

    const native = this.native;

    this.active = undefined;
    this.native = undefined;
    this.revision++;

    return native ? snapshotEditor(native) : undefined;
  }

  accepts(key: Key, generation: number) {
    return this.active === key && this.revision === generation;
  }

  restore(key: Key, snapshot: EditorSnapshot<State>) {
    if (this.active !== undefined) {
      throw new Error("Cannot hydrate an active session engine");
    }

    this.sessions.set(key, snapshotEditor(snapshot));
  }

  entries(): Array<[Key, EditorSnapshot<State>]> {
    return Array.from(this.sessions.entries(), ([key, value]) => [key, snapshotEditor(value)]);
  }
}
