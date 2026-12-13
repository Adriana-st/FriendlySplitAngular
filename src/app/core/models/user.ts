// A user as the API sends it back (and as we read it from the access token)
export interface User {
  _id?: string;
  name: string;
  email: string;
}

// What is sent to POST /auth/register
export interface RegisterUserDto {
  name: string;
  email: string;
  password: string;
}

// What is sent to POST /auth/login
export interface LoginUserDto {
  email: string;
  password: string;
}
