/**
 * Note: When using the Node.JS APIs, the config file
 * doesn't apply. Instead, pass options directly to the APIs.
 *
 * All configuration options: https://remotion.dev/docs/config
 */

import { Config } from "@remotion/cli/config";

Config.setEntryPoint("src/index.ts");

// Media lives in ./public (img, audio, data).
Config.setPublicDir("public");

Config.setRspack(true);
Config.setVideoImageFormat("jpeg");
Config.setJpegQuality(90);
Config.setOverwriteOutput(true);

// Tag output as standard limited-range BT.709 (the Remotion v5 default). Without it,
// JPEG frames produce full-range "yuvj420p" with untagged primaries, which some
// players and social platforms display with shifted paper/ink colors.
Config.setColorSpace("bt709");

// 16 logical cores / 16 GB RAM on this machine: 8 parallel tabs keeps memory sane at 1080p.
Config.setConcurrency(8);
