import { ConflictException, ForbiddenException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { Repository } from 'typeorm';
import { AccountStatus, RoleName } from '../common/enums';
import { AuthUser, JwtPayload } from '../common/interfaces/auth-user.interface';
import { Role } from '../roles/role.entity';
import { UserAccount } from '../users/user-account.entity';
import { UsersService } from '../users/users.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

export const BCRYPT_ROUNDS = 10;

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(UserAccount) private readonly users: Repository<UserAccount>,
    @InjectRepository(Role) private readonly roles: Repository<Role>,
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
  ) {}

  async register(dto: RegisterDto): Promise<UserAccount> {
    const emailTaken = await this.users.exists({ where: { email: dto.email } });
    if (emailTaken) throw new ConflictException('Email is already registered.');

    const role = await this.roles.findOne({ where: { roleName: dto.roleName } });
    if (!role) throw new NotFoundException(`Role ${dto.roleName} is not configured. Run the database seed first.`);

    const user = this.users.create({
      roleId: role.roleId,
      firstName: dto.firstName,
      lastName: dto.lastName,
      email: dto.email,
      passwordHash: await bcrypt.hash(dto.password, BCRYPT_ROUNDS),
      phoneNumber: dto.phoneNumber ?? null,
      accountStatus: AccountStatus.Active,
    });
    const saved = await this.users.save(user);
    return this.usersService.findById(saved.userId);
  }

  async login(dto: LoginDto) {
    const user = await this.users
      .createQueryBuilder('u')
      .addSelect('u.passwordHash')
      .innerJoinAndSelect('u.role', 'role')
      .where('u.email = :email', { email: dto.email })
      .getOne();

    const passwordMatches = user ? await bcrypt.compare(dto.password, user.passwordHash) : false;
    if (!user || !passwordMatches) {
      throw new UnauthorizedException('Invalid email or password.');
    }
    if (user.accountStatus !== AccountStatus.Active) {
      throw new ForbiddenException('This account is suspended.');
    }

    const payload: JwtPayload = { sub: user.userId, email: user.email, role: user.role.roleName as RoleName };
    const accessToken = await this.jwtService.signAsync(payload);
    const { passwordHash: _hidden, ...safeUser } = user;

    return {
      accessToken,
      tokenType: 'Bearer',
      expiresIn: this.config.get<string>('JWT_EXPIRES_IN', '1h'),
      user: safeUser,
    };
  }

  profile(user: AuthUser): Promise<UserAccount> {
    return this.usersService.findById(user.userId);
  }
}
