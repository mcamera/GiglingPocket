import type { InputIntent, NavState, ScreenId } from "./intents";

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function pushScreen(state: NavState, screen: ScreenId, destinations: ScreenId[]): NavState {
  return {
    ...state,
    screen,
    stack: [...state.stack, state.screen],
    savedFoci: [...state.savedFoci, state.focusIndex],
    focusIndex: 0,
    focusCount: destinations.length || 1,
    destinations,
  };
}

export function navReducer(state: NavState, intent: InputIntent): NavState {
  switch (intent) {
    case "Up":
    case "Left":
      return { ...state, focusIndex: clamp(state.focusIndex - 1, 0, state.focusCount - 1) };

    case "Down":
    case "Right":
      return { ...state, focusIndex: clamp(state.focusIndex + 1, 0, state.focusCount - 1) };

    case "A": {
      const destination = state.destinations[state.focusIndex];
      if (!destination) return state;
      // Push destination with a single focusable item (caller updates focusCount later)
      return pushScreen(state, destination, []);
    }

    case "B": {
      if (state.stack.length === 0 || state.screen === "home") {
        return state;
      }
      const prevScreen = state.stack[state.stack.length - 1];
      const restoredFocus = state.savedFoci[state.savedFoci.length - 1] ?? 0;
      return {
        ...state,
        screen: prevScreen,
        stack: state.stack.slice(0, -1),
        savedFoci: state.savedFoci.slice(0, -1),
        focusIndex: restoredFocus,
        focusCount: state.focusCount,
        destinations: state.destinations,
      };
    }

    case "Start": {
      if (state.screen === "settings") {
        return state;
      }
      return pushScreen(state, "settings", []);
    }

    case "Select":
      // Theme toggle is a caller-handled side effect; reducer leaves state unchanged.
      return state;

    default:
      return state;
  }
}
