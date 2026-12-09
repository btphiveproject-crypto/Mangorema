import { describe, expect, it } from 'vitest';
import {
  computeGhostUntilMs,
  computeVisibleFriendUids,
  DEFAULT_LOCATION_PRIVACY,
  isGhostModeCurrentlyActive,
  mergeFollowedFriendUids,
  resolveEffectiveGhostSettings,
} from '../src/utils/locationPrivacy';
import type { UserLocationPrivacySettings } from '../src/types';

describe('Location privacy & Ghost Mode utilities', () => {
  it('computes Ghost Mode expiry timestamps accurately', () => {
    const base = 1_700_000_000_000;
    expect(computeGhostUntilMs('2H', base)).toBe(base + 2 * 3600_000);
    expect(computeGhostUntilMs('4H', base)).toBe(base + 4 * 3600_000);
    expect(computeGhostUntilMs('24H', base)).toBe(base + 24 * 3600_000);
    expect(computeGhostUntilMs('INDEFINITE', base)).toBe(0);
  });

  it('enforces Ghost Mode active status for timed and indefinite modes', () => {
    const now = 1_700_000_000_000;
    const timedActive: UserLocationPrivacySettings = {
      ...DEFAULT_LOCATION_PRIVACY,
      ghostMode: true,
      ghostDuration: '2H',
      ghostUntilMs: now + 60_000,
    };
    expect(isGhostModeCurrentlyActive(timedActive, now)).toBe(true);
    expect(isGhostModeCurrentlyActive(timedActive, now + 60_000)).toBe(false);

    const indefinite: UserLocationPrivacySettings = {
      ...DEFAULT_LOCATION_PRIVACY,
      ghostMode: true,
      ghostDuration: 'INDEFINITE',
      ghostUntilMs: 0,
    };
    expect(isGhostModeCurrentlyActive(indefinite, now + 999_999_999)).toBe(true);
  });

  it('auto-expires timed Ghost Mode in resolveEffectiveGhostSettings', () => {
    const now = 1_700_000_000_000;
    const expired: UserLocationPrivacySettings = {
      visibilityMode: 'ALL_FRIENDS',
      selectedFriendUids: ['friend-1'],
      ghostMode: true,
      ghostDuration: '2H',
      ghostUntilMs: now - 1,
    };
    const resolved = resolveEffectiveGhostSettings(expired, now);
    expect(resolved.ghostMode).toBe(false);
    expect(resolved.ghostUntilMs).toBe(0);
  });

  it('never leaks visibleToUids when Ghost Mode or NONE visibility is active', () => {
    const now = 1_700_000_000_000;
    const allFriends = ['friend-1', 'friend-2', 'self-uid'];

    const ghostSettings: UserLocationPrivacySettings = {
      visibilityMode: 'ALL_FRIENDS',
      selectedFriendUids: ['friend-1'],
      ghostMode: true,
      ghostDuration: '24H',
      ghostUntilMs: now + 10_000,
    };
    expect(computeVisibleFriendUids(ghostSettings, allFriends, 'self-uid', now)).toEqual([]);

    const noneSettings: UserLocationPrivacySettings = {
      visibilityMode: 'NONE',
      selectedFriendUids: ['friend-1'],
      ghostMode: false,
      ghostDuration: '2H',
      ghostUntilMs: 0,
    };
    expect(computeVisibleFriendUids(noneSettings, allFriends, 'self-uid', now)).toEqual([]);
  });

  it('filters audience strictly for ALL_FRIENDS and SELECTED_FRIENDS', () => {
    const now = 1_700_000_000_000;
    const allFriends = ['friend-1', 'friend-2', 'self-uid', 'friend-2', '../bad-id'];

    expect(
      computeVisibleFriendUids(
        {
          visibilityMode: 'ALL_FRIENDS',
          selectedFriendUids: ['friend-1'],
          ghostMode: false,
          ghostDuration: '2H',
          ghostUntilMs: 0,
        },
        allFriends,
        'self-uid',
        now
      )
    ).toEqual(['friend-1', 'friend-2']);

    expect(
      computeVisibleFriendUids(
        {
          visibilityMode: 'SELECTED_FRIENDS',
          selectedFriendUids: ['friend-2', 'self-uid'],
          ghostMode: false,
          ghostDuration: '2H',
          ghostUntilMs: 0,
        },
        allFriends,
        'self-uid',
        now
      )
    ).toEqual(['friend-2']);
  });

  it('merges cloud and local followed friend UIDs safely with deduplication and 50-item cap', () => {
    const cloud = ['uid-a', 'uid-b', 'self-uid', '../hack'];
    const local = ['uid-b', 'uid-c', 'uid-d'];
    expect(mergeFollowedFriendUids(cloud, local, 'self-uid')).toEqual([
      'uid-a',
      'uid-b',
      'uid-c',
      'uid-d',
    ]);

    const huge = Array.from({ length: 70 }, (_, idx) => `friend-${idx}`);
    expect(mergeFollowedFriendUids(huge, [], 'self-uid')).toHaveLength(50);
  });
});
