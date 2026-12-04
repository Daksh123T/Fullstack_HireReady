import { createContext, useCallback, useContext, useState } from 'react';
import { useAuth } from './AuthContext';

const DriveContext = createContext(null);

const INITIAL_RESULTS = {
  aptitude: null,
  technical: null,
  hr: null,
};

const readDriveState = (storageKey) => {
  if (!storageKey) {
    return { roundResults: INITIAL_RESULTS, isFullDrive: false };
  }
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return { roundResults: INITIAL_RESULTS, isFullDrive: false };
    const parsed = JSON.parse(raw);
    return {
      roundResults: parsed.roundResults || INITIAL_RESULTS,
      isFullDrive: Boolean(parsed.isFullDrive),
    };
  } catch {
    return { roundResults: INITIAL_RESULTS, isFullDrive: false };
  }
};

function DriveStateContainer({ storageKey, children }) {
  const [driveState, setDriveState] = useState(() => readDriveState(storageKey));

  const persistDrive = useCallback(
    (nextState) => {
      if (!storageKey) return;
      localStorage.setItem(storageKey, JSON.stringify(nextState));
    },
    [storageKey]
  );

  const saveRoundResult = useCallback(
    (roundKey, result) => {
      setDriveState((prev) => {
        const updated = {
          ...prev,
          roundResults: { ...prev.roundResults, [roundKey]: result },
        };
        persistDrive(updated);
        return updated;
      });
    },
    [persistDrive]
  );

  const startFullDriveMode = useCallback(
    (enabled = true) => {
      setDriveState((prev) => {
        const updated = { ...prev, isFullDrive: enabled };
        persistDrive(updated);
        return updated;
      });
    },
    [persistDrive]
  );

  const resetDrive = useCallback(() => {
    setDriveState({ roundResults: INITIAL_RESULTS, isFullDrive: false });
    if (storageKey) {
      localStorage.removeItem(storageKey);
    }
    localStorage.removeItem('hireready_active_drive_id');
  }, [storageKey]);

  const { roundResults, isFullDrive } = driveState;

  const completedRounds = {
    aptitude: Boolean(roundResults.aptitude),
    technical: Boolean(roundResults.technical),
    hr: Boolean(roundResults.hr),
  };

  const completedCount = Object.values(completedRounds).filter(Boolean).length;

  return (
    <DriveContext.Provider
      value={{
        roundResults,
        completedRounds,
        completedCount,
        isFullDrive,
        saveRoundResult,
        startFullDriveMode,
        resetDrive,
      }}
    >
      {children}
    </DriveContext.Provider>
  );
}

export function DriveProvider({ children }) {
  const { user } = useAuth();
  const storageKey = user?.id ? `hireready_drive_${user.id}` : null;

  return (
    <DriveStateContainer key={storageKey || 'guest'} storageKey={storageKey}>
      {children}
    </DriveStateContainer>
  );
}

export function useDrive() {
  const ctx = useContext(DriveContext);
  if (!ctx) {
    throw new Error('useDrive must be used within a DriveProvider');
  }
  return ctx;
}
