/** React Router v7 behaviour opted into now (also silences the v6 "future flag" console warnings). */
export const ROUTER_FUTURE = { v7_startTransition: true, v7_relativeSplatPath: true } as const

/** Future flags for `createBrowserRouter` / `createMemoryRouter`. */
export const DATA_ROUTER_FUTURE = {
  v7_relativeSplatPath: true,
  v7_fetcherPersist: true,
  v7_normalizeFormMethod: true,
  v7_partialHydration: true,
  v7_skipActionErrorRevalidation: true,
} as const
