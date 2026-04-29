# Lessons Learned

## Incident: SDK Canary Build Failures (Phase 0, March 2026)

### What happened

`npx create-expo-app@latest` installed Expo SDK 55 canary (`55.0.10-canary-20260328`) instead of a stable release. This caused a chain of 5 build failures over ~2 hours before being resolved by migrating to SDK 54 stable.

### Root cause

The npm `latest` dist-tag for the `expo` package pointed to a canary prerelease build. This is a known npm behavior — `npm publish` without `--tag` moves the `latest` tag to the new version, even for prereleases ([npm/cli#7553](https://github.com/npm/cli/issues/7553)).

### Failure chain

| # | Failure | Cause | Time lost |
|---|---------|-------|-----------|
| 1 | npm peer dep conflicts | Sentry can't resolve against canary semver | 15 min |
| 2 | EAS build: Install deps | `.npmrc` not committed to repo | 15 min |
| 3 | EAS build: Install pods | Reanimated v4 needs `react-native-worklets` (not auto-installed) | 20 min |
| 4 | EAS build: Install pods | MMKV v4 uses NitroModules (not in CocoaPods trunk) | 20 min |
| 5 | EAS build: expo-doctor | Missing `adaptive-icon.png`, Sentry version mismatch | 10 min |

Plus ~40 min of investigation, SDK migration attempts (55 stable → 54 stable), and retries.

### What should have been done

1. **Verify SDK version immediately** — "canary" in a version string is a red flag. Should have checked `npm view expo dist-tags` and pinned to stable.
2. **Run validation before first EAS build** — `npx expo-doctor` + `npx expo prebuild --clean` would have caught failures 3, 4, and 5 in 30 seconds locally.
3. **Read native module migration docs** — MMKV v4 changelog and Reanimated v4 docs explicitly document the NitroModules and worklets requirements.
4. **Use `npx expo install` not `npm install`** for all native packages.

### Rules added to the project notes

- Pre-Build Checklist (mandatory before any EAS build)
- Dependency Safety Rules (pinning, compatibility checking)
- Project Bootstrap Rules (always specify SDK, never trust `@latest`)
- Additional Common Gotchas (MMKV v3, worklets, canary tags, .npmrc)

### Prevention for future projects

```bash
# Always create with explicit SDK version
npx create-expo-app@latest MyApp --template default@sdk-54

# Always validate before first EAS build
npx tsc --noEmit
npx expo-doctor
npx expo install --check
npx expo prebuild --clean
```

### Key takeaway

Speed of writing code ≠ speed of shipping. Spending 10 minutes validating before the first build saves hours of debugging failed cloud builds.
