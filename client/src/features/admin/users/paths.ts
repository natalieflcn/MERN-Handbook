// Every admin Users URL, in one place. Students are named by their id.
export const usersPaths = {
  users: "/admin/users",
  user: (userId: string) => `/admin/users/${userId}`,
};
