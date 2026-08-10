import { useEffect } from 'react';
import { Platform, NativeModules, AppState } from 'react-native';

// This hooks into the native Android module that handles Intents
const { IntentHandler } = NativeModules;

export const useShareIntent = (onShare: (fileUri: string, mimeType: string) => void) => {
    useEffect(() => {
        if (Platform.OS !== 'android') return;

        const checkIntent = async () => {
            try {
                // Check if the app was opened with a file
                if (IntentHandler && IntentHandler.getIntentData) {
                    const intentData = await IntentHandler.getIntentData();
                    
                    if (intentData && intentData.uri) {
                        // We caught a file! Pass it to our callback.
                        onShare(intentData.uri, intentData.mimeType || 'image/*');
                        // Clear the intent so it doesn't fire twice
                        IntentHandler.clearIntent();
                    }
                }
            } catch (e) {
                console.error("Error handling share intent", e);
            }
        };

        // Check on mount
        checkIntent();

        // Check when app returns to foreground
        const subscription = AppState.addEventListener('change', (nextAppState) => {
            if (nextAppState === 'active') {
                checkIntent();
            }
        });

        return () => {
            subscription.remove();
        };
    }, [onShare]);
};