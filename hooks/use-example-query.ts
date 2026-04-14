import { useQuery } from "@tanstack/react-query";
import { getExampleData } from "@/lib/api";

export function useExampleQuery() {
	return useQuery({
		queryKey: ["example"],
		queryFn: getExampleData,
	});
}
