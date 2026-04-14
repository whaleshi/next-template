import { create } from "zustand";
import { persist } from "zustand/middleware";

interface UserState {
	address: string | null;
	setAddress: (address: string | null) => void;
	clearUser: () => void;
}

export const useUserStore = create<UserState>()(
	persist(
		(set) => ({
			address: null,
			setAddress: (address) => set({ address }),
			clearUser: () => set({ address: null }),
		}),
		{
			name: "user-storage",
		}
	)
);
