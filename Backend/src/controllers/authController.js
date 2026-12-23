import { authenticateUser, registerUser } from "../modules/authService.js";

export async function register(req, res, next) {
  try {
    const user = await registerUser(req.body);
    res.status(201).json({ message: "Registration successful.", user });
  } catch (error) {
    next(error);
  }
}

export async function login(req, res, next) {
  try {
    const result = await authenticateUser(req.body);
    res.json(result);
  } catch (error) {
    next(error);
  }
}
