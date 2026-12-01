'use client'

import { createJSONStorage, indexedDbAdapter } from '@ez-kit/zu-store/persist'

import { PreferenceControls } from './persist-storage/controls'
import { createPreferences } from './persist-storage/store'

const prefs = createPreferences('ez-kit-guide-zu-store-indexed-db', createJSONStorage(indexedDbAdapter()))

export default function PreferencesExample() {
	return (
		<prefs.Provider>
			<PreferenceControls prefs={prefs} />
		</prefs.Provider>
	)
}
