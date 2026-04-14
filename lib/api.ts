import { ApiResponse } from "@/types";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "";

export async function fetcher<T>(
	url: string,
	options?: RequestInit
): Promise<T> {
	const res = await fetch(`${API_BASE_URL}${url}`, {
		headers: {
			"Content-Type": "application/json",
		},
		...options,
	});

	if (!res.ok) {
		throw new Error(`API Error: ${res.status} ${res.statusText}`);
	}

	return res.json() as Promise<T>;
}

// 示例：配合 React Query 使用的 queryFn
export async function getExampleData(): Promise<
	ApiResponse<{ message: string }>
> {
	return fetcher<ApiResponse<{ message: string }>>("/example");
}

// hooks/use-example-query.ts

// 标准 React Query Hook：

// import { useQuery } from "@tanstack/react-query";
// import { getExampleData } from "@/lib/api";

// export function useExampleQuery() {
//   return useQuery({
//     queryKey: ["example"],
//     queryFn: getExampleData,
//   });
// }

// 在组件里这样用

// import { useExampleQuery } from "@/hooks/use-example-query";

// function SomeComponent() {
//   const { data, isLoading, error } = useExampleQuery();

//   if (isLoading) return <div>Loading...</div>;
//   if (error) return <div>Error: {error.message}</div>;

//   return <div>{data?.data.message}</div>;
// }
// 后续你每加一个 API，就在 lib/api.ts 里写一个 queryFn，在 hooks/ 里写一个对应的 useQuery hook 即可
