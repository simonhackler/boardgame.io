import type {
  DebugComponent,
  DebugComponentConstructor,
  _ClientImpl,
} from './client';

type SubscriptionState = {
  client: _ClientImpl;
  debuggableClients: _ClientImpl[];
};
type SubscribeCallback = (arg: SubscriptionState) => void;
type UnsubscribeCallback = () => void;
type DebugComponentInstance =
  | { kind: 'svelte5'; unmount: () => void }
  | { kind: 'legacy'; component: { $destroy(): void } };

function isLegacyDebugComponent(
  component: DebugComponent,
): component is DebugComponentConstructor {
  return '$destroy' in component.prototype;
}

/**
 * Class to manage boardgame.io clients and limit debug panel rendering.
 */
export class ClientManager {
  private debugPanel: DebugComponentInstance | null;
  private currentClient: _ClientImpl | null;
  private pendingClient: _ClientImpl | null;
  private clients: Map<_ClientImpl, _ClientImpl>;
  private subscribers: Map<symbol, SubscribeCallback>;

  constructor() {
    this.debugPanel = null;
    this.currentClient = null;
    this.pendingClient = null;
    this.clients = new Map();
    this.subscribers = new Map();
  }

  /**
   * Register a client with the client manager.
   */
  register(client: _ClientImpl): void {
    // Add client to clients map.
    this.clients.set(client, client);
    // Mount debug for this client (no-op if another debug is already mounted).
    this.mountNextAvailableDebug();
    this.notifySubscribers();
  }

  /**
   * Unregister a client from the client manager.
   */
  unregister(client: _ClientImpl): void {
    // Remove client from clients map.
    this.clients.delete(client);

    if (this.pendingClient === client) {
      this.pendingClient = null;
    }

    if (this.currentClient === client) {
      // If the removed client owned the debug panel, unmount it.
      this.unmountDebug();
    }

    this.mountNextAvailableDebug();
    this.notifySubscribers();
  }

  /**
   * Subscribe to the client manager state.
   * Calls the passed callback each time the current client changes or a client
   * registers/unregisters.
   * Returns a function to unsubscribe from the state updates.
   */
  subscribe(callback: SubscribeCallback): UnsubscribeCallback {
    const id = Symbol();
    this.subscribers.set(id, callback);
    callback(this.getState());
    return () => {
      this.subscribers.delete(id);
    };
  }

  /**
   * Switch to a client with a matching playerID.
   */
  switchPlayerID(playerID: string): void {
    // For multiplayer clients, try switching control to a different client
    // that is using the same transport layer.
    if (this.currentClient.multiplayer) {
      for (const [client] of this.clients) {
        if (
          client.playerID === playerID &&
          client.debugOpt !== false &&
          client.multiplayer === this.currentClient.multiplayer
        ) {
          this.switchToClient(client);
          return;
        }
      }
    }

    // If no client matches, update the playerID for the current client.
    this.currentClient.updatePlayerID(playerID);
    this.notifySubscribers();
  }

  /**
   * Set the passed client as the active client for debugging.
   */
  switchToClient(client: _ClientImpl): void {
    if (client === this.currentClient && this.debugPanel !== null) return;
    this.pendingClient = null;
    this.unmountDebug();
    void this.mountDebug(client);
    this.notifySubscribers();
  }

  /**
   * Notify all subscribers of changes to the client manager state.
   */
  private notifySubscribers(): void {
    const arg = this.getState();
    this.subscribers.forEach((cb) => {
      cb(arg);
    });
  }

  /**
   * Get the client manager state.
   */
  private getState(): SubscriptionState {
    return {
      client: this.currentClient,
      debuggableClients: this.getDebuggableClients(),
    };
  }

  /**
   * Get an array of the registered clients that haven’t disabled the debug panel.
   */
  private getDebuggableClients(): _ClientImpl[] {
    return [...this.clients.values()].filter(
      (client) => client.debugOpt !== false,
    );
  }

  /**
   * Mount the next available debuggable client.
   */
  private mountNextAvailableDebug(): void {
    if (this.debugPanel !== null || this.pendingClient !== null) {
      return;
    }

    for (const client of this.getDebuggableClients()) {
      void this.mountDebug(client);
      return;
    }
  }

  /**
   * Mount the debug panel using the passed client.
   */
  private async mountDebug(client: _ClientImpl): Promise<void> {
    if (
      client.debugOpt === false ||
      this.debugPanel !== null ||
      this.pendingClient !== null ||
      typeof document === 'undefined'
    ) {
      return;
    }

    this.pendingClient = client;

    try {
      let DebugImpl: DebugComponent | undefined;
      let target: Element | Document | ShadowRoot | null = document.body;

      if (process.env.NODE_ENV !== 'production') {
        const module = await import('./debug/Debug.svelte');
        DebugImpl = module.default as unknown as DebugComponent;
      }

      if (client.debugOpt && client.debugOpt !== true) {
        DebugImpl = client.debugOpt.impl || DebugImpl;
        if ('target' in client.debugOpt) {
          target = client.debugOpt.target as HTMLElement | null;
        }
      }

      if (
        this.pendingClient !== client ||
        this.debugPanel !== null ||
        !this.clients.has(client) ||
        !DebugImpl ||
        target === null
      ) {
        return;
      }

      this.currentClient = client;
      const props = { clientManager: this };
      if (isLegacyDebugComponent(DebugImpl)) {
        this.debugPanel = {
          kind: 'legacy',
          component: new DebugImpl({
            target,
            props,
          }),
        };
      } else {
        const { mount, unmount } = await import('svelte');
        const component = mount(DebugImpl, { target, props });
        this.debugPanel = {
          kind: 'svelte5',
          unmount: () => void unmount(component),
        };
      }
    } finally {
      if (this.pendingClient === client) {
        this.pendingClient = null;
      }
    }
  }

  /**
   * Unmount the debug panel.
   */
  private unmountDebug(): void {
    if (this.debugPanel?.kind === 'legacy') {
      this.debugPanel.component.$destroy();
    } else if (this.debugPanel) {
      this.debugPanel.unmount();
    }
    this.debugPanel = null;
    this.currentClient = null;
  }
}
