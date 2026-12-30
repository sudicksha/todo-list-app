"use strict";

/*
 * API base URL resolution.
 *
 * The Express backend serves this frontend on port 5000, where "/api" works.
 * When the page is opened through another tool (VS Code Live Server, file://,
 * etc.), fall back to the local backend origin. Set window.TODO_API_BASE_URL
 * before this file to override it (for example a different port).
 */
(function resolveApiBaseUrl() {
  if (window.TODO_API_BASE_URL) return;

  var isServedByBackend = window.location.port === "5000";
  var isLocalFile = window.location.protocol === "file:";

  window.TODO_API_BASE_URL = isServedByBackend && !isLocalFile
    ? "/api"
    : "http://localhost:5000/api";
})();
