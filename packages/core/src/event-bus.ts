export type Topic = 'items' | 'todos';

export type TopicListener = (topic: Topic) => void;

export class EventBus {
  private readonly _listeners = new Set<TopicListener>();

  publish(topic: Topic): void {
    for (const listener of this._listeners) {
      listener(topic);
    }
  }

  subscribe(listener: TopicListener): () => void {
    this._listeners.add(listener);
    return (): void => {
      this._listeners.delete(listener);
    };
  }
}
