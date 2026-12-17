import {
  ConflictException,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { CreateLoginDto } from './dto/create-login.dto';
import { SignInDto } from './dto/sign-in.dto';
import { UpdateLocationDto } from './dto/update-location.dto';
import { UpdateLoginDto } from './dto/update-login.dto';
import { PasswordHasher } from './password-hasher';
import { JWT_SIGNER } from './jwt-signer';
import type { JwtSigner } from './jwt-signer';
import { USER_REPOSITORY } from './repositories/user.repository';
import type { UserRepositoryInterface } from './repositories/user.repository.interface';
import type { User } from './entities/user.entitie';

@Injectable()
export class LoginService {
  constructor(
    private readonly passwordHasher: PasswordHasher,
    @Inject(JWT_SIGNER)
    private readonly jwtService: JwtSigner,
    @Inject(USER_REPOSITORY)
    private readonly usersRepository: UserRepositoryInterface,
  ) {}

  async hashPassword(password: string) {
    return this.passwordHasher.hash(password);
  }

  async checkPassword(password: string, storedHash: string | undefined) {
    if (storedHash === undefined) {
      return false;
    }

    return this.passwordHasher.verify(password, storedHash);
  }

  async register(
    createLoginDto: CreateLoginDto,
  ): Promise<Omit<User, 'passwordHash'>> {
    const email = createLoginDto.email.trim().toLowerCase();
    if (await this.usersRepository.findByEmail(email)) {
      throw new ConflictException('Email already registered');
    }

    const passwordHash = await this.passwordHasher.hash(
      createLoginDto.password,
    );

    const user = await this.usersRepository.create(email, {
      name: createLoginDto.name.trim(),
      passwordHash,
      latitude: createLoginDto.latitude,
      longitude: createLoginDto.longitude,
    });

    const { passwordHash: _passwordHash, ...safeUser } = user;
    return safeUser;
  }

  async signIn(
    signInDto: SignInDto,
  ): Promise<{ accessToken: string; user: Omit<User, 'passwordHash'> }> {
    const email = signInDto.email.trim().toLowerCase();
    const user = await this.usersRepository.findByEmail(email);

    if (
      !user ||
      !(await this.passwordHasher.verify(signInDto.password, user.passwordHash))
    ) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const accessToken = await this.jwtService.signAsync({
      sub: user.id,
      email: user.email,
    });
    const { passwordHash: _passwordHash, ...safeUser } = user;
    return { accessToken, user: safeUser };
  }

  async updateLocation(
    userId: string,
    updateLocationDto: UpdateLocationDto,
  ): Promise<Omit<User, 'passwordHash'>> {
    const user = await this.usersRepository.updateLocation(
      userId,
      updateLocationDto,
    );
    const { passwordHash: _passwordHash, ...safeUser } = user;
    return safeUser;
  }

  findAll() {
    return `This action returns all login`;
  }

  findOne(id: number) {
    return `This action returns a #${id} login`;
  }

  update(id: number, updateLoginDto: UpdateLoginDto) {
    return `This action updates a #${id} login`;
  }

  remove(id: number) {
    return `This action removes a #${id} login`;
  }
}
