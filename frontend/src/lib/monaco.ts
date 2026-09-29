/**
 * Monaco is self-hosted rather than pulled from a CDN at runtime.
 *
 * Reasons this is deliberate: the editor must work on locked-down campus wifi
 * during a fest, it must not add a third-party origin to the page that serves
 * problem statements, and the version must be pinned with the rest of the build
 * instead of floating. The cost is bundle size, which is why the editor chunk is
 * lazy-loaded and split out in vite.config.ts.
 */
import { loader } from "@monaco-editor/react";
import * as monaco from "monaco-editor";
import editorWorker from "monaco-editor/editor/editor.worker?worker";

// Java, Python and C++ highlighting come from the basic-languages tokenizers,
// which need no dedicated worker. Only the core editor worker is required.
self.MonacoEnvironment = {
  getWorker: () => new editorWorker(),
};

loader.config({ monaco });

export { monaco };
