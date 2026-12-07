export const TAB_AUTO_ADVANCE_MS = 4200;

export interface TabControllerState {
  activeIndex: number;
  tabCount: number;
  autoAdvanceStopped: boolean;
  isHovered: boolean;
  elapsedMs: number;
}

export function createTabController(tabCount: number, initialIndex = 0): TabControllerState {
  return {
    activeIndex: initialIndex,
    tabCount,
    autoAdvanceStopped: false,
    isHovered: false,
    elapsedMs: 0,
  };
}

export function tickTabController(
  state: TabControllerState,
  deltaMs: number
): { state: TabControllerState; didAdvance: boolean } {
  if (state.autoAdvanceStopped || state.isHovered || deltaMs <= 0) {
    return { state, didAdvance: false };
  }
  const nextElapsed = state.elapsedMs + deltaMs;
  if (nextElapsed >= TAB_AUTO_ADVANCE_MS) {
    return {
      state: {
        ...state,
        activeIndex: (state.activeIndex + 1) % state.tabCount,
        elapsedMs: 0,
      },
      didAdvance: true,
    };
  }
  return {
    state: {
      ...state,
      elapsedMs: nextElapsed,
    },
    didAdvance: false,
  };
}

export function selectTabManually(state: TabControllerState, index: number): TabControllerState {
  const clamped = Math.max(0, Math.min(state.tabCount - 1, index));
  return {
    ...state,
    activeIndex: clamped,
    autoAdvanceStopped: true,
    elapsedMs: 0,
  };
}

export function setTabBarHovered(state: TabControllerState, hovered: boolean): TabControllerState {
  return {
    ...state,
    isHovered: hovered,
  };
}

export function getTabProgress(state: TabControllerState): number {
  if (state.autoAdvanceStopped) return 0;
  return Math.max(0, Math.min(1, state.elapsedMs / TAB_AUTO_ADVANCE_MS));
}

export interface ContactSalesInput {
  fullName: string;
  workEmail: string;
  company: string;
  teamSize: string;
  focusArea: string;
  notes: string;
}

export interface ValidationErrors {
  [field: string]: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateContactSalesForm(input: ContactSalesInput): ValidationErrors {
  const errors: ValidationErrors = {};
  if (input.fullName.trim().length < 2) {
    errors.fullName = 'Please enter your full name.';
  }
  if (!EMAIL_PATTERN.test(input.workEmail.trim())) {
    errors.workEmail = 'Enter a valid work email address.';
  }
  if (input.company.trim().length < 2) {
    errors.company = 'Please enter your company name.';
  }
  if (!input.teamSize.trim()) {
    errors.teamSize = 'Select your sales team size.';
  }
  return errors;
}

export interface SignInInput {
  email: string;
  password: string;
}

export function validateSignInForm(input: SignInInput): ValidationErrors {
  const errors: ValidationErrors = {};
  if (!EMAIL_PATTERN.test(input.email.trim())) {
    errors.email = 'Enter a valid work email address.';
  }
  if (input.password.length < 6) {
    errors.password = 'Password must be at least 6 characters.';
  }
  return errors;
}
