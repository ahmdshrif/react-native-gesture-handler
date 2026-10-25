import { ActionType } from '../../../ActionType';
import { PointerType } from '../../../PointerType';
import { State } from '../../../State';
import type { AdaptedEvent } from '../../interfaces';
import { EventTypes } from '../../interfaces';
import type { GestureHandlerDelegate } from '../../tools/GestureHandlerDelegate';
import GestureHandlerOrchestrator from '../../tools/GestureHandlerOrchestrator';
import FlingGestureHandler from '../FlingGestureHandler';
import type IGestureHandler from '../IGestureHandler';

class TestFlingGestureHandler extends FlingGestureHandler {
  public pointerDown(event: AdaptedEvent): void {
    this.onPointerDown(event);
  }

  public pointerUp(event: AdaptedEvent): void {
    this.onPointerUp(event);
  }
}

function pointerEvent(eventType: EventTypes, time: number): AdaptedEvent {
  return {
    x: 20,
    y: 20,
    offsetX: 20,
    offsetY: 20,
    pointerId: 0,
    eventType,
    pointerType: PointerType.TOUCH,
    time,
  };
}

function createHandler() {
  const delegate = {
    init: jest.fn(),
    detach: jest.fn(),
    reset: jest.fn(),
    onActivate: jest.fn(),
    onFail: jest.fn(),
    onCancel: jest.fn(),
    onEnd: jest.fn(),
    onEnabledChange: jest.fn(),
    updateDOM: jest.fn(),
  } as unknown as GestureHandlerDelegate<unknown, IGestureHandler>;

  const handler = new TestFlingGestureHandler(delegate);
  handler.init(1, { current: {} } as never, ActionType.JS_FUNCTION_OLD_API);
  handler.setGestureConfig({ enabled: true });

  // The full event pipeline is not under test, silence event emission.
  handler.sendEvent = jest.fn();

  return handler;
}

// Lets the orchestrator reset the finished handler, it does so in a microtask.
const flushMicrotasks = () => Promise.resolve();

describe('FlingGestureHandler max duration timeout', () => {
  beforeEach(() => {
    jest.useFakeTimers({ doNotFake: ['queueMicrotask'] });
  });

  afterEach(() => {
    jest.useRealTimers();
    // The orchestrator is a singleton, drop handlers recorded by the test.
    (
      GestureHandlerOrchestrator.instance as unknown as {
        gestureHandlers: IGestureHandler[];
      }
    ).gestureHandlers = [];
  });

  test('a failed fling does not leave its timeout pending', async () => {
    const handler = createHandler();

    handler.pointerDown(pointerEvent(EventTypes.DOWN, 0));
    expect(handler.state).toBe(State.BEGAN);

    // Released without moving, so it is too slow and fails.
    handler.pointerUp(pointerEvent(EventTypes.UP, 100));
    expect(handler.state).toBe(State.FAILED);

    await flushMicrotasks();
    expect(handler.state).toBe(State.UNDETERMINED);
    expect(jest.getTimerCount()).toBe(0);
  });

  test('the timeout of a failed fling does not fail the next one', async () => {
    const handler = createHandler();

    handler.pointerDown(pointerEvent(EventTypes.DOWN, 0));
    jest.advanceTimersByTime(100);
    handler.pointerUp(pointerEvent(EventTypes.UP, 100));
    await flushMicrotasks();

    jest.advanceTimersByTime(500);
    handler.pointerDown(pointerEvent(EventTypes.DOWN, 600));
    expect(handler.state).toBe(State.BEGAN);

    // 800ms after the first press, but only 200ms into the second one.
    jest.advanceTimersByTime(200);
    expect(handler.state).toBe(State.BEGAN);

    // The second fling still fails once its own max duration is exceeded.
    jest.advanceTimersByTime(600);
    expect(handler.state).toBe(State.FAILED);
  });

  test('cancelling a fling clears its timeout', async () => {
    const handler = createHandler();

    handler.pointerDown(pointerEvent(EventTypes.DOWN, 0));
    handler.cancel();
    expect(handler.state).toBe(State.CANCELLED);

    await flushMicrotasks();
    expect(jest.getTimerCount()).toBe(0);
  });
});
