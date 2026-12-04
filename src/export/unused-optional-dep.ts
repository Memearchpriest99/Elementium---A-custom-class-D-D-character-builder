// Stand-in for jsPDF's optional html2canvas / canvg / dompurify (only used by jsPDF's html() and canvas
// features, which the app never calls). Aliased in vite.config.ts so they stay out of the build.
export default undefined;
