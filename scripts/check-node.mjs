const major = Number.parseInt(process.versions.node.split(".")[0], 10);

if (major < 18) {
  console.error(
    `\nNode ${process.version} is too old for Vite 6 (needs Node 18+).\n` +
      `From this directory, run:\n` +
      `  nvm use\n` +
      `  npm run dev\n`,
  );
  process.exit(1);
}
