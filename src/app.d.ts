declare global {
	namespace App {
		/** Open overlays (shallow routing, so the browser's Back button closes them). */
		interface PageState {
			/** Full-screen search on small screens. */
			search?: boolean;
			/** Slot key whose dialog is open. */
			slot?: string;
		}
	}
}

export {};
