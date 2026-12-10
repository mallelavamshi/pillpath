/// <reference types="vite/client" />
declare module '*.cypher?raw' {
  const src: string;
  export default src;
}
