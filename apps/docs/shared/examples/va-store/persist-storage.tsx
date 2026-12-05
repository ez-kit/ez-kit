'use client'

import { createJSONStorage, localStorageAdapter } from '@ez-kit/va-store/persist'

import { PreferenceControls } from './persist-storage/controls'
import { createPreferences } from './persist-storage/store'

const prefs = createPreferences('ez-kit-guide-va-store-storage', createJSONStorage(localStorageAdapter()))

export default function PreferencesExample() {
	return (
		<prefs.Provider>
			<PreferenceControls prefs={prefs} />
		</prefs.Provider>
	)
}
