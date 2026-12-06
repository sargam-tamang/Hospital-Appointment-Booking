import jwt from "jsonwebtoken";

export function authHeader(user = { id: 7, email: "patient@example.com" }) {
  const token = jwt.sign(user, process.env.JWT_SECRET);
  return { Authorization: `Bearer ${token}` };
}
