export interface JwtPayload {
  sub: string;
  email: string;
  nome: string;
  permissions: string[];
}