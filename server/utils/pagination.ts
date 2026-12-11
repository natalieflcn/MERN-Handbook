const PAGE_SIZE = 10;

export interface Pagination {
  page: number;
  pageCount: number;
  pageSize: number;
  total: number;
}

// Works out which page to send, from ?page= and the number of rows. A page
// that doesn't exist becomes the nearest one that does.
export function paginate(requested: unknown, total: number): Pagination {
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const wanted = Math.floor(Number(requested)) || 1; // not a number: page 1
  const page = Math.min(Math.max(1, wanted), pageCount);
  return { page, pageCount, pageSize: PAGE_SIZE, total };
}
