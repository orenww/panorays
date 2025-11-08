# 🎯 15 שאלות Live Coding לראיון NestJS

## 📊 רמות קושי
- 🟢 **Junior-Mid (1-5)** - בסיס, CRUD, validation
- 🟡 **Mid (6-10)** - Security, patterns, optimization
- 🔴 **Senior (11-15)** - Architecture, testing, production

---

## 🟢 JUNIOR-MID LEVEL

### 1️⃣ הוסף הצפנת סיסמאות (bcrypt)

**דרישות:**
- התקן `bcrypt`
- הצפן סיסמאות ב-`register`
- השווה סיסמאות מוצפנות ב-`login`
- טפל ב-errors

**קבצים לערוך:**
- [src/users/users.service.ts](src/users/users.service.ts)
- [src/auth/auth.service.ts](src/auth/auth.service.ts)

**Steps:**
```typescript
// 1. Install
npm install bcrypt
npm install -D @types/bcrypt

// 2. ב-UsersService.create()
import * as bcrypt from 'bcrypt';

async create(username: string, password: string) {
  // בדוק אם קיים
  const existing = await this.userRepository.findOneBy({ username });
  if (existing) {
    throw new ConflictException('Username already exists');
  }

  // הצפן סיסמה
  const saltRounds = 10;
  const hashedPassword = await bcrypt.hash(password, saltRounds);

  // שמור
  const user = this.userRepository.create({
    username,
    password: hashedPassword,
  });
  return this.userRepository.save(user);
}

// 3. ב-AuthService.login()
async login(dto: LoginDto) {
  const user = await this.usersService.findByUserName(dto.username);

  // השווה סיסמה
  const isPasswordValid = await bcrypt.compare(dto.password, user.password);
  if (!isPasswordValid) {
    throw new UnauthorizedException('Invalid credentials');
  }

  // יצור token
  const payload = { sub: user.id, username: user.username };
  return {
    access_token: await this.jwtService.signAsync(payload),
  };
}
```

**בדיקה:**
```bash
# Register
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"test","password":"test123"}'

# Login
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"test","password":"test123"}'
```

**שאלות follow-up:**
- מה זה salt rounds ולמה 10?
- האם לשנות סיסמאות קיימות ב-DB?
- מה יקרה אם bcrypt זורק error?

---

### 2️⃣ הוסף קשר בין Users ל-Books (Relations)

**דרישות:**
- כל ספר שייך למשתמש (ownerId)
- רק הבעלים יכול לערוך/למחוק
- הוסף `GET /users/:id/books`
- הוסף `GET /books?userId=123`

**Steps:**
```typescript
// 1. עדכן BookEntity
@Entity()
export class BookEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  title: string;

  @Column()
  author: string;

  @Column()
  year: number;

  @ManyToOne(() => UserEntity, user => user.books)
  owner: UserEntity;

  @Column()
  ownerId: number;

  @CreateDateColumn()
  createdAt: Date;
}

// 2. עדכן UserEntity
@Entity()
export class UserEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true })
  username: string;

  @Column()
  @Exclude()
  password: string;

  @OneToMany(() => BookEntity, book => book.owner)
  books: BookEntity[];
}

// 3. עדכן CreateBookDto
export class CreateBookDto {
  @IsString()
  @MinLength(3)
  @MaxLength(200)
  title: string;

  @IsString()
  @MinLength(2)
  @MaxLength(120)
  author: string;

  @IsInt()
  @Min(1000)
  @Max(2025)
  year: number;

  @IsInt()
  ownerId: number;
}

// 4. צור Custom Decorator
import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export const CurrentUser = createParamDecorator(
  (data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    return request.user;
  },
);

// 5. עדכן BooksController
@Post()
@UseGuards(JwtAuthGuard, RateLimitGuard)
async create(@Body() dto: CreateBookDto, @CurrentUser() user: any) {
  return this.booksService.create({ ...dto, ownerId: user.userId });
}

@Put(':id')
@UseGuards(JwtAuthGuard, ApiKeyGuard)
async update(
  @Param('id', ParseIntPipe) id: number,
  @Body() dto: UpdateBookDto,
  @CurrentUser() user: any
) {
  // בדוק בעלות
  const book = await this.booksService.getOne(id);
  if (book.ownerId !== user.userId) {
    throw new ForbiddenException('You can only update your own books');
  }
  return this.booksService.updateOne(id, dto);
}

// 6. הוסף endpoint ל-UsersController
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get(':id/books')
  async getUserBooks(@Param('id', ParseIntPipe) id: number) {
    return this.usersService.getUserBooks(id);
  }
}

// 7. הוסף method ל-UsersService
async getUserBooks(userId: number) {
  const user = await this.userRepository.findOne({
    where: { id: userId },
    relations: ['books'],
  });
  if (!user) {
    throw new NotFoundException('User not found');
  }
  return user.books;
}
```

**בדיקה:**
```bash
# Login
TOKEN=$(curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"test","password":"test123"}' | jq -r .access_token)

# Create book
curl -X POST http://localhost:3000/books \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"title":"My Book","author":"Me","year":2024,"ownerId":1}'

# Get user's books
curl http://localhost:3000/users/1/books
```

---

### 3️⃣ שפר את JwtAuthGuard

**דרישות:**
- תקן את ה-implementation הנוכחי
- הוסף error handling נכון
- בדוק שה-token valid
- הוסף user ל-request

**Steps:**
```typescript
// 1. עדכן JwtAuthGuard
import { Injectable, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  canActivate(context: ExecutionContext) {
    // קרא ל-passport JWT strategy
    return super.canActivate(context);
  }

  handleRequest(err: any, user: any, info: any) {
    // אם יש error או אין user - זרוק exception
    if (err || !user) {
      throw err || new UnauthorizedException('Invalid or missing token');
    }
    return user;
  }
}

// 2. ודא ש-JwtStrategy מחזיר נכון
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor() {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_SECRET || 'fallback-secret',
    });
  }

  async validate(payload: any) {
    // payload = { sub: userId, username: 'test', iat: ..., exp: ... }
    return {
      userId: payload.sub,
      username: payload.username,
    };
  }
}

// 3. השתמש ב-Guard
@Controller('auth')
export class AuthController {
  @Get('profile')
  @UseGuards(JwtAuthGuard)
  getProfile(@CurrentUser() user: any) {
    return user;
  }
}
```

**בדיקה:**
```bash
# ללא token
curl http://localhost:3000/auth/profile
# Expected: 401 Unauthorized

# עם token לא תקין
curl -H "Authorization: Bearer invalid-token" http://localhost:3000/auth/profile
# Expected: 401 Unauthorized

# עם token תקין
TOKEN=$(curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"test","password":"test123"}' | jq -r .access_token)

curl -H "Authorization: Bearer $TOKEN" http://localhost:3000/auth/profile
# Expected: { userId: 1, username: 'test' }
```

---

### 4️⃣ צור Custom Validator - IsNotFutureYear

**דרישות:**
- צור decorator `@IsNotFutureYear()`
- השתמש בו ב-CreateBookDto
- הוסף custom error message
- בדוק שנה לא בעתיד

**Steps:**
```typescript
// 1. צור validator file
// src/common/validators/is-not-future-year.validator.ts
import {
  registerDecorator,
  ValidationOptions,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator';

@ValidatorConstraint({ async: false })
export class IsNotFutureYearConstraint implements ValidatorConstraintInterface {
  validate(year: number) {
    const currentYear = new Date().getFullYear();
    return year <= currentYear;
  }

  defaultMessage() {
    return 'Year cannot be in the future';
  }
}

export function IsNotFutureYear(validationOptions?: ValidationOptions) {
  return function (object: Object, propertyName: string) {
    registerDecorator({
      target: object.constructor,
      propertyName: propertyName,
      options: validationOptions,
      constraints: [],
      validator: IsNotFutureYearConstraint,
    });
  };
}

// 2. השתמש ב-DTO
import { IsNotFutureYear } from '../common/validators/is-not-future-year.validator';

export class CreateBookDto {
  @IsString()
  @MinLength(3)
  @MaxLength(200)
  title: string;

  @IsString()
  @MinLength(2)
  @MaxLength(120)
  author: string;

  @IsInt()
  @Min(1000)
  @IsNotFutureYear({ message: 'Book year cannot be in the future' })
  year: number;
}
```

**בדיקה:**
```bash
# שנה בעתיד - צריך להיכשל
curl -X POST http://localhost:3000/books \
  -H "Content-Type: application/json" \
  -d '{"title":"Future Book","author":"Me","year":2030}'
# Expected: 400 Bad Request
```

**שאלות follow-up:**
- איך תיצור validator אסינכרוני?
- איך תעביר parameters ל-validator?
- מה ההבדל בין validator ל-pipe?

---

### 5️⃣ הוסף Pagination Metadata

**דרישות:**
- החזר total count של ספרים
- החזר hasMore (יש עוד דפים?)
- החזר currentPage, totalPages
- שמור על backward compatibility

**Steps:**
```typescript
// 1. צור response DTO
// src/books/dto/paginated-books.dto.ts
export class PaginatedBooksDto {
  data: BookEntity[];
  meta: {
    total: number;
    offset: number;
    limit: number;
    hasMore: boolean;
    currentPage: number;
    totalPages: number;
  };
}

// 2. עדכן BooksService.list()
async list(query: ListBooksQueryDto): Promise<PaginatedBooksDto> {
  const { offset = 0, limit = 10, search } = query;

  const qb = this.bookRepository.createQueryBuilder('book');

  if (search) {
    qb.where('LOWER(book.title) LIKE LOWER(:search)', {
      search: `%${search}%`,
    }).orWhere('LOWER(book.author) LIKE LOWER(:search)', {
      search: `%${search}%`,
    });
  }

  // קבל total count לפני pagination
  const total = await qb.getCount();

  // Apply pagination
  const data = await qb.skip(offset).take(limit).getMany();

  // חשב metadata
  const hasMore = offset + limit < total;
  const currentPage = Math.floor(offset / limit) + 1;
  const totalPages = Math.ceil(total / limit);

  return {
    data,
    meta: {
      total,
      offset,
      limit,
      hasMore,
      currentPage,
      totalPages,
    },
  };
}

// 3. עדכן controller
@Get()
async list(@Query() query: ListBooksQueryDto): Promise<PaginatedBooksDto> {
  return this.booksService.list(query);
}
```

**בדיקה:**
```bash
curl "http://localhost:3000/books?limit=5&offset=0"
# Expected:
# {
#   "data": [...],
#   "meta": {
#     "total": 20,
#     "offset": 0,
#     "limit": 5,
#     "hasMore": true,
#     "currentPage": 1,
#     "totalPages": 4
#   }
# }
```

---

## 🟡 MID LEVEL

### 6️⃣ הוסף Refresh Token Mechanism

**דרישות:**
- Access token (15 דקות) + Refresh token (7 ימים)
- `POST /auth/refresh` endpoint
- שמור refresh tokens ב-DB
- Revoke tokens on logout

**Steps:**
```typescript
// 1. צור RefreshTokenEntity
// src/auth/entities/refresh-token.entity.ts
import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, CreateDateColumn } from 'typeorm';
import { UserEntity } from '../../users/user-entity';

@Entity()
export class RefreshTokenEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  token: string;

  @ManyToOne(() => UserEntity)
  user: UserEntity;

  @Column()
  userId: number;

  @Column()
  expiresAt: Date;

  @CreateDateColumn()
  createdAt: Date;

  @Column({ default: false })
  isRevoked: boolean;
}

// 2. עדכן AuthModule
@Module({
  imports: [
    UsersModule,
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'fallback-secret',
      signOptions: { expiresIn: '15m' }, // 15 דקות
    }),
    TypeOrmModule.forFeature([RefreshTokenEntity]),
  ],
  // ...
})

// 3. עדכן AuthService
import { randomBytes } from 'crypto';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
    @InjectRepository(RefreshTokenEntity)
    private refreshTokenRepo: Repository<RefreshTokenEntity>,
  ) {}

  async login(dto: LoginDto) {
    const user = await this.usersService.findByUserName(dto.username);
    const isValid = await bcrypt.compare(dto.password, user.password);

    if (!isValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // צור access token
    const accessToken = await this.createAccessToken(user);

    // צור refresh token
    const refreshToken = await this.createRefreshToken(user);

    return {
      access_token: accessToken,
      refresh_token: refreshToken,
      expires_in: 900, // 15 minutes
    };
  }

  private async createAccessToken(user: UserEntity) {
    const payload = { sub: user.id, username: user.username };
    return this.jwtService.signAsync(payload);
  }

  private async createRefreshToken(user: UserEntity) {
    // צור token אקראי
    const token = randomBytes(64).toString('hex');

    // תוקף של 7 ימים
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    // שמור ב-DB
    const refreshToken = this.refreshTokenRepo.create({
      token,
      userId: user.id,
      expiresAt,
    });
    await this.refreshTokenRepo.save(refreshToken);

    return token;
  }

  async refresh(refreshToken: string) {
    // מצא token ב-DB
    const tokenEntity = await this.refreshTokenRepo.findOne({
      where: { token: refreshToken, isRevoked: false },
      relations: ['user'],
    });

    if (!tokenEntity) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    // בדוק תוקף
    if (new Date() > tokenEntity.expiresAt) {
      throw new UnauthorizedException('Refresh token expired');
    }

    // צור access token חדש
    const accessToken = await this.createAccessToken(tokenEntity.user);

    return {
      access_token: accessToken,
      expires_in: 900,
    };
  }

  async logout(refreshToken: string) {
    await this.refreshTokenRepo.update(
      { token: refreshToken },
      { isRevoked: true }
    );
  }
}

// 4. צור DTOs
// src/auth/dto/refresh.dto.ts
export class RefreshDto {
  @IsString()
  refresh_token: string;
}

// 5. הוסף endpoints
@Controller('auth')
export class AuthController {
  @Post('refresh')
  async refresh(@Body() dto: RefreshDto) {
    return this.authService.refresh(dto.refresh_token);
  }

  @Post('logout')
  @UseGuards(JwtAuthGuard)
  async logout(@Body() dto: RefreshDto) {
    await this.authService.logout(dto.refresh_token);
    return { message: 'Logged out successfully' };
  }
}
```

**בדיקה:**
```bash
# Login
RESPONSE=$(curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"test","password":"test123"}')

ACCESS_TOKEN=$(echo $RESPONSE | jq -r .access_token)
REFRESH_TOKEN=$(echo $RESPONSE | jq -r .refresh_token)

# Use access token (עובד)
curl -H "Authorization: Bearer $ACCESS_TOKEN" \
  http://localhost:3000/auth/profile

# אחרי 15 דקות... access token expired
# Refresh
NEW_RESPONSE=$(curl -X POST http://localhost:3000/auth/refresh \
  -H "Content-Type: application/json" \
  -d "{\"refresh_token\":\"$REFRESH_TOKEN\"}")

NEW_ACCESS_TOKEN=$(echo $NEW_RESPONSE | jq -r .access_token)

# Logout
curl -X POST http://localhost:3000/auth/logout \
  -H "Authorization: Bearer $NEW_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"refresh_token\":\"$REFRESH_TOKEN\"}"
```

---

### 7️⃣ הוסף Redis Caching

**דרישות:**
- Cache לרשימת ספרים
- TTL של 5 דקות
- Invalidate on create/update/delete
- Cache key strategy

**Steps:**
```typescript
// 1. התקן dependencies
npm install @nestjs/cache-manager cache-manager
npm install cache-manager-redis-store
npm install -D @types/cache-manager

// 2. הגדר CacheModule
// src/app.module.ts
import { CacheModule } from '@nestjs/cache-manager';
import * as redisStore from 'cache-manager-redis-store';

@Module({
  imports: [
    CacheModule.register({
      isGlobal: true,
      store: redisStore,
      host: process.env.REDIS_HOST || 'localhost',
      port: process.env.REDIS_PORT || 6379,
      ttl: 300, // 5 minutes default
    }),
    // ... other imports
  ],
})

// 3. עדכן BooksService
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';

@Injectable()
export class BooksService {
  constructor(
    @InjectRepository(BookEntity)
    private bookRepository: Repository<BookEntity>,
    @Inject(CACHE_MANAGER)
    private cacheManager: Cache,
  ) {}

  async list(query: ListBooksQueryDto): Promise<PaginatedBooksDto> {
    // צור cache key
    const cacheKey = `books:list:${JSON.stringify(query)}`;

    // בדוק cache
    const cached = await this.cacheManager.get<PaginatedBooksDto>(cacheKey);
    if (cached) {
      console.log('Cache hit:', cacheKey);
      return cached;
    }

    console.log('Cache miss:', cacheKey);

    // Query from DB
    const { offset = 0, limit = 10, search } = query;
    const qb = this.bookRepository.createQueryBuilder('book');

    if (search) {
      qb.where('LOWER(book.title) LIKE LOWER(:search)', {
        search: `%${search}%`,
      }).orWhere('LOWER(book.author) LIKE LOWER(:search)', {
        search: `%${search}%`,
      });
    }

    const total = await qb.getCount();
    const data = await qb.skip(offset).take(limit).getMany();

    const result = {
      data,
      meta: {
        total,
        offset,
        limit,
        hasMore: offset + limit < total,
        currentPage: Math.floor(offset / limit) + 1,
        totalPages: Math.ceil(total / limit),
      },
    };

    // שמור ב-cache
    await this.cacheManager.set(cacheKey, result, 300); // 5 minutes

    return result;
  }

  async create(dto: CreateBookDto) {
    const book = this.bookRepository.create(dto);
    const saved = await this.bookRepository.save(book);

    // Invalidate cache
    await this.invalidateListCache();

    return saved;
  }

  async updateOne(id: number, dto: UpdateBookDto) {
    const book = await this.getOne(id);
    Object.assign(book, dto);
    const updated = await this.bookRepository.save(book);

    // Invalidate caches
    await this.invalidateListCache();
    await this.cacheManager.del(`book:${id}`);

    return updated;
  }

  async deleteOne(id: number) {
    const book = await this.getOne(id);
    await this.bookRepository.remove(book);

    // Invalidate caches
    await this.invalidateListCache();
    await this.cacheManager.del(`book:${id}`);
  }

  private async invalidateListCache() {
    // מחק כל keys שמתחילים ב-books:list:
    const keys = await this.cacheManager.store.keys('books:list:*');
    await Promise.all(keys.map(key => this.cacheManager.del(key)));
  }

  // Cache single book
  async getOne(id: number) {
    const cacheKey = `book:${id}`;

    const cached = await this.cacheManager.get<BookEntity>(cacheKey);
    if (cached) {
      return cached;
    }

    const book = await this.bookRepository.findOne({ where: { id } });
    if (!book) {
      throw new NotFoundException('Book not found');
    }

    await this.cacheManager.set(cacheKey, book, 300);
    return book;
  }
}
```

**בדיקה:**
```bash
# התחל Redis
docker run -d -p 6379:6379 redis

# קריאה ראשונה - cache miss
curl "http://localhost:3000/books?limit=10"
# Console: Cache miss: books:list:{"limit":10}

# קריאה שנייה - cache hit
curl "http://localhost:3000/books?limit=10"
# Console: Cache hit: books:list:{"limit":10}

# צור ספר חדש
curl -X POST http://localhost:3000/books \
  -H "Content-Type: application/json" \
  -d '{"title":"New","author":"Me","year":2024}'

# קריאה שוב - cache miss (invalidated)
curl "http://localhost:3000/books?limit=10"
# Console: Cache miss: books:list:{"limit":10}
```

---

### 8️⃣ הוסף Role-Based Access Control (RBAC)

**דרישות:**
- Roles: ADMIN, USER, GUEST
- Admin יכול למחוק כל ספר
- User יכול למחוק רק ספרים שלו
- RolesGuard

**Steps:**
```typescript
// 1. צור enum
// src/common/enums/role.enum.ts
export enum Role {
  ADMIN = 'admin',
  USER = 'user',
  GUEST = 'guest',
}

// 2. עדכן UserEntity
import { Role } from '../common/enums/role.enum';

@Entity()
export class UserEntity {
  // ... existing fields

  @Column({
    type: 'simple-enum',
    enum: Role,
    default: Role.USER,
  })
  role: Role;
}

// 3. צור Roles decorator
// src/common/decorators/roles.decorator.ts
import { SetMetadata } from '@nestjs/common';
import { Role } from '../enums/role.enum';

export const ROLES_KEY = 'roles';
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);

// 4. צור RolesGuard
// src/common/guards/roles.guard.ts
import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../decorators/roles.decorator';
import { Role } from '../enums/role.enum';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredRoles) {
      return true; // אין דרישה לrole מסוים
    }

    const { user } = context.switchToHttp().getRequest();
    return requiredRoles.some((role) => user.role === role);
  }
}

// 5. עדכן JwtStrategy להחזיר role
async validate(payload: any) {
  // צריך לשלוף user מה-DB כדי לקבל role עדכני
  const user = await this.usersService.findById(payload.sub);
  return {
    userId: user.id,
    username: user.username,
    role: user.role,
  };
}

// 6. השתמש בcontroller
@Controller('books')
export class BooksController {
  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN) // רק admin
  async adminDelete(@Param('id', ParseIntPipe) id: number) {
    return this.booksService.deleteOne(id);
  }

  @Delete('my/:id')
  @UseGuards(JwtAuthGuard)
  async deleteMyBook(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: any
  ) {
    // בדוק בעלות
    const book = await this.booksService.getOne(id);
    if (book.ownerId !== user.userId && user.role !== Role.ADMIN) {
      throw new ForbiddenException('You can only delete your own books');
    }
    return this.booksService.deleteOne(id);
  }
}

// 7. הוסף endpoint ליצירת admin
@Controller('users')
export class UsersController {
  @Post('make-admin/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN) // רק admin יכול ליצור admin
  async makeAdmin(@Param('id', ParseIntPipe) id: number) {
    return this.usersService.updateRole(id, Role.ADMIN);
  }
}
```

**בדיקה:**
```bash
# Login as user
USER_TOKEN=$(curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"user","password":"test123"}' | jq -r .access_token)

# נסה למחוק ספר כuser - צריך להיכשל
curl -X DELETE http://localhost:3000/books/1 \
  -H "Authorization: Bearer $USER_TOKEN"
# Expected: 403 Forbidden

# Login as admin
ADMIN_TOKEN=$(curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}' | jq -r .access_token)

# מחק ספר כadmin - צריך להצליח
curl -X DELETE http://localhost:3000/books/1 \
  -H "Authorization: Bearer $ADMIN_TOKEN"
# Expected: 200 OK
```

---

### 9️⃣ הוסף Winston Logger

**דרישות:**
- החלף console.log ב-Winston
- Logs לקובץ + console
- Log levels: error, warn, info, debug
- Log format עם timestamp

**Steps:**
```typescript
// 1. התקן dependencies
npm install winston nest-winston

// 2. צור logger module
// src/common/logger/logger.module.ts
import { Module } from '@nestjs/common';
import { WinstonModule } from 'nest-winston';
import * as winston from 'winston';

const logFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.errors({ stack: true }),
  winston.format.splat(),
  winston.format.printf(({ timestamp, level, message, stack }) => {
    return `${timestamp} [${level.toUpperCase()}]: ${message}${stack ? '\n' + stack : ''}`;
  }),
);

@Module({
  imports: [
    WinstonModule.forRoot({
      transports: [
        // Console
        new winston.transports.Console({
          format: winston.format.combine(
            winston.format.colorize(),
            logFormat,
          ),
        }),
        // Error log file
        new winston.transports.File({
          filename: 'logs/error.log',
          level: 'error',
          format: logFormat,
        }),
        // Combined log file
        new winston.transports.File({
          filename: 'logs/combined.log',
          format: logFormat,
        }),
      ],
    }),
  ],
})
export class LoggerModule {}

// 3. הוסף ל-AppModule
@Module({
  imports: [
    LoggerModule,
    // ... other imports
  ],
})

// 4. צור LoggingInterceptor
// src/common/interceptors/logging.interceptor.ts
import { Injectable, NestInterceptor, ExecutionContext, CallHandler, Inject } from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { WINSTON_MODULE_PROVIDER } from 'nest-winston';
import { Logger } from 'winston';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  constructor(
    @Inject(WINSTON_MODULE_PROVIDER) private readonly logger: Logger,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const { method, url, ip } = request;
    const userAgent = request.get('user-agent') || '';
    const startTime = Date.now();

    this.logger.info(`Incoming ${method} ${url} from ${ip} - ${userAgent}`);

    return next.handle().pipe(
      tap({
        next: () => {
          const response = context.switchToHttp().getResponse();
          const { statusCode } = response;
          const duration = Date.now() - startTime;

          this.logger.info(
            `Completed ${method} ${url} ${statusCode} - ${duration}ms`
          );
        },
        error: (error) => {
          const duration = Date.now() - startTime;
          this.logger.error(
            `Failed ${method} ${url} - ${duration}ms`,
            error.stack
          );
        },
      }),
    );
  }
}

// 5. הפעל globally
// src/main.ts
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { WINSTON_MODULE_NEST_PROVIDER } from 'nest-winston';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Use Winston as main logger
  app.useLogger(app.get(WINSTON_MODULE_NEST_PROVIDER));

  // Global interceptor
  app.useGlobalInterceptors(new LoggingInterceptor(app.get(WINSTON_MODULE_PROVIDER)));

  await app.listen(3000);
}

// 6. השתמש בservices
import { Inject } from '@nestjs/common';
import { WINSTON_MODULE_PROVIDER } from 'nest-winston';
import { Logger } from 'winston';

@Injectable()
export class BooksService {
  constructor(
    @InjectRepository(BookEntity)
    private bookRepository: Repository<BookEntity>,
    @Inject(WINSTON_MODULE_PROVIDER)
    private readonly logger: Logger,
  ) {}

  async create(dto: CreateBookDto) {
    this.logger.info('Creating new book', { title: dto.title });

    try {
      const book = this.bookRepository.create(dto);
      const saved = await this.bookRepository.save(book);

      this.logger.info('Book created successfully', { id: saved.id });
      return saved;
    } catch (error) {
      this.logger.error('Failed to create book', error.stack);
      throw error;
    }
  }
}
```

**בדיקה:**
```bash
# צור תיקיית logs
mkdir logs

# הפעל את השרת
npm run start:dev

# שלח requests
curl http://localhost:3000/books

# בדוק logs
cat logs/combined.log
cat logs/error.log
```

---

### 🔟 הוסף Cursor-Based Pagination

**דרישות:**
- החלף offset-based ב-cursor-based
- Cursor = Base64 encoded ID
- החזר nextCursor, prevCursor
- עדיף לרשימות גדולות

**Steps:**
```typescript
// 1. עדכן query DTO
// src/books/dto/list-books-cursor.query.dto.ts
import { IsOptional, IsString, IsInt, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';

export class ListBooksCursorQueryDto {
  @IsOptional()
  @IsString()
  cursor?: string; // Base64 encoded book ID

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  @Type(() => Number)
  limit?: number = 10;

  @IsOptional()
  @IsString()
  search?: string;
}

// 2. צור response DTO
export class CursorPaginatedBooksDto {
  data: BookEntity[];
  meta: {
    nextCursor: string | null;
    prevCursor: string | null;
    hasMore: boolean;
    limit: number;
  };
}

// 3. עדכן service
async listWithCursor(query: ListBooksCursorQueryDto): Promise<CursorPaginatedBooksDto> {
  const { cursor, limit = 10, search } = query;

  const qb = this.bookRepository.createQueryBuilder('book');

  // Decode cursor
  let cursorId = 0;
  if (cursor) {
    try {
      cursorId = parseInt(Buffer.from(cursor, 'base64').toString('utf-8'));
    } catch {
      throw new BadRequestException('Invalid cursor');
    }
    qb.where('book.id > :cursorId', { cursorId });
  }

  // Search
  if (search) {
    qb.andWhere(
      new Brackets((qb) => {
        qb.where('LOWER(book.title) LIKE LOWER(:search)', {
          search: `%${search}%`,
        }).orWhere('LOWER(book.author) LIKE LOWER(:search)', {
          search: `%${search}%`,
        });
      }),
    );
  }

  // Get limit + 1 כדי לדעת אם יש עוד
  qb.orderBy('book.id', 'ASC').take(limit + 1);

  const books = await qb.getMany();

  // Check if there are more results
  const hasMore = books.length > limit;
  const data = hasMore ? books.slice(0, limit) : books;

  // Generate cursors
  const nextCursor = hasMore && data.length > 0
    ? Buffer.from(data[data.length - 1].id.toString()).toString('base64')
    : null;

  const prevCursor = data.length > 0 && cursorId > 0
    ? Buffer.from(data[0].id.toString()).toString('base64')
    : null;

  return {
    data,
    meta: {
      nextCursor,
      prevCursor,
      hasMore,
      limit,
    },
  };
}

// 4. הוסף endpoint
@Controller('books')
export class BooksController {
  @Get('cursor')
  async listWithCursor(@Query() query: ListBooksCursorQueryDto) {
    return this.booksService.listWithCursor(query);
  }
}
```

**בדיקה:**
```bash
# קריאה ראשונה
RESPONSE=$(curl "http://localhost:3000/books/cursor?limit=5")
echo $RESPONSE | jq .

# קבל nextCursor
NEXT_CURSOR=$(echo $RESPONSE | jq -r .meta.nextCursor)

# קריאה עם cursor
curl "http://localhost:3000/books/cursor?limit=5&cursor=$NEXT_CURSOR" | jq .
```

**יתרונות:**
- ✅ ביצועים טובים יותר מoffset
- ✅ עובד טוב עם real-time data
- ✅ אין "page drift" כשמוסיפים/מוחקים items

---

## 🔴 SENIOR LEVEL

### 1️⃣1️⃣ כתוב Unit Tests מקיפים ל-BooksService

**דרישות:**
- Test כל method: create, list, getOne, update, delete
- Mock repository
- Test success & error cases
- Coverage > 90%

**Steps:**
```typescript
// src/books/books.service.spec.ts
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { NotFoundException } from '@nestjs/common';
import { BooksService } from './books.service';
import { BookEntity } from './entities/book.entity';
import { CreateBookDto } from './dto/create-book.dto';
import { UpdateBookDto } from './dto/update-book.dto';

describe('BooksService', () => {
  let service: BooksService;
  let repository: Repository<BookEntity>;

  const mockRepository = {
    create: jest.fn(),
    save: jest.fn(),
    findOne: jest.fn(),
    remove: jest.fn(),
    createQueryBuilder: jest.fn(() => ({
      where: jest.fn().mockReturnThis(),
      orWhere: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      take: jest.fn().mockReturnThis(),
      getMany: jest.fn(),
      getCount: jest.fn(),
    })),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BooksService,
        {
          provide: getRepositoryToken(BookEntity),
          useValue: mockRepository,
        },
      ],
    }).compile();

    service = module.get<BooksService>(BooksService);
    repository = module.get<Repository<BookEntity>>(getRepositoryToken(BookEntity));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a book successfully', async () => {
      const dto: CreateBookDto = {
        title: 'Test Book',
        author: 'Test Author',
        year: 2024,
      };

      const savedBook = { id: 1, ...dto, createdAt: new Date() };

      mockRepository.create.mockReturnValue(savedBook);
      mockRepository.save.mockResolvedValue(savedBook);

      const result = await service.create(dto);

      expect(mockRepository.create).toHaveBeenCalledWith(dto);
      expect(mockRepository.save).toHaveBeenCalledWith(savedBook);
      expect(result).toEqual(savedBook);
    });

    it('should throw error when save fails', async () => {
      const dto: CreateBookDto = {
        title: 'Test Book',
        author: 'Test Author',
        year: 2024,
      };

      mockRepository.create.mockReturnValue(dto);
      mockRepository.save.mockRejectedValue(new Error('DB Error'));

      await expect(service.create(dto)).rejects.toThrow('DB Error');
    });
  });

  describe('getOne', () => {
    it('should return a book when found', async () => {
      const book = {
        id: 1,
        title: 'Test Book',
        author: 'Test Author',
        year: 2024,
        createdAt: new Date(),
      };

      mockRepository.findOne.mockResolvedValue(book);

      const result = await service.getOne(1);

      expect(mockRepository.findOne).toHaveBeenCalledWith({ where: { id: 1 } });
      expect(result).toEqual(book);
    });

    it('should throw NotFoundException when book not found', async () => {
      mockRepository.findOne.mockResolvedValue(null);

      await expect(service.getOne(999)).rejects.toThrow(NotFoundException);
      await expect(service.getOne(999)).rejects.toThrow('Book not found');
    });
  });

  describe('list', () => {
    it('should return paginated books', async () => {
      const books = [
        { id: 1, title: 'Book 1', author: 'Author 1', year: 2024 },
        { id: 2, title: 'Book 2', author: 'Author 2', year: 2023 },
      ];

      const queryBuilder = mockRepository.createQueryBuilder();
      queryBuilder.getMany.mockResolvedValue(books);
      queryBuilder.getCount.mockResolvedValue(2);

      const result = await service.list({ offset: 0, limit: 10 });

      expect(result.data).toEqual(books);
      expect(result.meta.total).toBe(2);
      expect(result.meta.hasMore).toBe(false);
    });

    it('should filter by search term', async () => {
      const books = [
        { id: 1, title: 'TypeScript Book', author: 'Author', year: 2024 },
      ];

      const queryBuilder = mockRepository.createQueryBuilder();
      queryBuilder.getMany.mockResolvedValue(books);
      queryBuilder.getCount.mockResolvedValue(1);

      await service.list({ search: 'TypeScript', offset: 0, limit: 10 });

      expect(queryBuilder.where).toHaveBeenCalled();
      expect(queryBuilder.orWhere).toHaveBeenCalled();
    });
  });

  describe('updateOne', () => {
    it('should update a book successfully', async () => {
      const existingBook = {
        id: 1,
        title: 'Old Title',
        author: 'Author',
        year: 2023,
      };

      const updateDto: UpdateBookDto = { title: 'New Title' };

      const updatedBook = { ...existingBook, ...updateDto };

      mockRepository.findOne.mockResolvedValue(existingBook);
      mockRepository.save.mockResolvedValue(updatedBook);

      const result = await service.updateOne(1, updateDto);

      expect(result.title).toBe('New Title');
      expect(mockRepository.save).toHaveBeenCalled();
    });

    it('should throw NotFoundException when updating non-existent book', async () => {
      mockRepository.findOne.mockResolvedValue(null);

      await expect(service.updateOne(999, { title: 'New' }))
        .rejects.toThrow(NotFoundException);
    });
  });

  describe('deleteOne', () => {
    it('should delete a book successfully', async () => {
      const book = {
        id: 1,
        title: 'Test Book',
        author: 'Author',
        year: 2024,
      };

      mockRepository.findOne.mockResolvedValue(book);
      mockRepository.remove.mockResolvedValue(book);

      await service.deleteOne(1);

      expect(mockRepository.findOne).toHaveBeenCalledWith({ where: { id: 1 } });
      expect(mockRepository.remove).toHaveBeenCalledWith(book);
    });

    it('should throw NotFoundException when deleting non-existent book', async () => {
      mockRepository.findOne.mockResolvedValue(null);

      await expect(service.deleteOne(999)).rejects.toThrow(NotFoundException);
    });
  });
});
```

**הרצה:**
```bash
# Run tests
npm run test books.service.spec.ts

# With coverage
npm run test:cov books.service.spec.ts

# Watch mode
npm run test:watch books.service.spec.ts
```

---

### 1️⃣2️⃣ כתוב E2E Tests לAuth Flow

**דרישות:**
- Test register → login → protected route
- Test invalid credentials
- Test token expiration (mock time)
- Test refresh token flow

**Steps:**
```typescript
// test/auth.e2e-spec.ts
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from './../src/app.module';
import { getRepositoryToken } from '@nestjs/typeorm';
import { UserEntity } from '../src/users/user-entity';
import { Repository } from 'typeorm';

describe('Authentication (e2e)', () => {
  let app: INestApplication;
  let userRepository: Repository<UserEntity>;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }));

    await app.init();

    userRepository = moduleFixture.get(getRepositoryToken(UserEntity));
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    // Clear users before each test
    await userRepository.delete({});
  });

  describe('/auth/register (POST)', () => {
    it('should register a new user', () => {
      return request(app.getHttpServer())
        .post('/auth/register')
        .send({
          username: 'testuser',
          password: 'test123',
        })
        .expect(201)
        .expect((res) => {
          expect(res.body).toHaveProperty('id');
          expect(res.body.username).toBe('testuser');
          expect(res.body).not.toHaveProperty('password'); // excluded
        });
    });

    it('should fail with duplicate username', async () => {
      // Register first user
      await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          username: 'testuser',
          password: 'test123',
        });

      // Try to register again
      return request(app.getHttpServer())
        .post('/auth/register')
        .send({
          username: 'testuser',
          password: 'different',
        })
        .expect(409)
        .expect((res) => {
          expect(res.body.message).toContain('already exists');
        });
    });

    it('should fail with invalid data', () => {
      return request(app.getHttpServer())
        .post('/auth/register')
        .send({
          username: 'ab', // too short
          password: '123', // too short
        })
        .expect(400);
    });
  });

  describe('/auth/login (POST)', () => {
    beforeEach(async () => {
      // Create a test user
      await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          username: 'logintest',
          password: 'test123456',
        });
    });

    it('should login successfully and return JWT', () => {
      return request(app.getHttpServer())
        .post('/auth/login')
        .send({
          username: 'logintest',
          password: 'test123456',
        })
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('access_token');
          expect(typeof res.body.access_token).toBe('string');
        });
    });

    it('should fail with wrong password', () => {
      return request(app.getHttpServer())
        .post('/auth/login')
        .send({
          username: 'logintest',
          password: 'wrongpassword',
        })
        .expect(401);
    });

    it('should fail with non-existent user', () => {
      return request(app.getHttpServer())
        .post('/auth/login')
        .send({
          username: 'doesnotexist',
          password: 'test123',
        })
        .expect(404);
    });
  });

  describe('/auth/profile (GET)', () => {
    let accessToken: string;

    beforeEach(async () => {
      // Register and login
      await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          username: 'profiletest',
          password: 'test123456',
        });

      const loginResponse = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          username: 'profiletest',
          password: 'test123456',
        });

      accessToken = loginResponse.body.access_token;
    });

    it('should get profile with valid token', () => {
      return request(app.getHttpServer())
        .get('/auth/profile')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('userId');
          expect(res.body).toHaveProperty('username');
          expect(res.body.username).toBe('profiletest');
        });
    });

    it('should fail without token', () => {
      return request(app.getHttpServer())
        .get('/auth/profile')
        .expect(401);
    });

    it('should fail with invalid token', () => {
      return request(app.getHttpServer())
        .get('/auth/profile')
        .set('Authorization', 'Bearer invalid-token')
        .expect(401);
    });
  });

  describe('Complete Auth Flow', () => {
    it('should complete register → login → access protected route', async () => {
      const username = 'flowtest';
      const password = 'test123456';

      // 1. Register
      await request(app.getHttpServer())
        .post('/auth/register')
        .send({ username, password })
        .expect(201);

      // 2. Login
      const loginRes = await request(app.getHttpServer())
        .post('/auth/login')
        .send({ username, password })
        .expect(200);

      const token = loginRes.body.access_token;
      expect(token).toBeDefined();

      // 3. Access protected route
      await request(app.getHttpServer())
        .get('/auth/profile')
        .set('Authorization', `Bearer ${token}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.username).toBe(username);
        });
    });
  });
});
```

**הרצה:**
```bash
npm run test:e2e auth.e2e-spec.ts
```

---

### 1️⃣3️⃣ הוסף File Upload (Book Cover Images)

**דרישות:**
- העלאת תמונת כריכה לספר
- Validation: max 5MB, jpg/png only
- שמירה ב-filesystem
- Serve static files
- `POST /books/:id/cover`

**Steps:**
```typescript
// 1. התקן dependencies
npm install @nestjs/platform-express multer
npm install -D @types/multer

// 2. צור upload configuration
// src/books/config/multer.config.ts
import { diskStorage } from 'multer';
import { extname } from 'path';
import { BadRequestException } from '@nestjs/common';

export const multerConfig = {
  storage: diskStorage({
    destination: './uploads/covers',
    filename: (req, file, callback) => {
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
      const ext = extname(file.originalname);
      callback(null, `book-cover-${uniqueSuffix}${ext}`);
    },
  }),
  fileFilter: (req: any, file: any, callback: any) => {
    if (!file.originalname.match(/\.(jpg|jpeg|png)$/)) {
      return callback(
        new BadRequestException('Only image files (jpg, png) are allowed'),
        false,
      );
    }
    callback(null, true);
  },
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB
  },
};

// 3. עדכן BookEntity
@Entity()
export class BookEntity {
  // ... existing fields

  @Column({ nullable: true })
  coverImage?: string;
}

// 4. עדכן BooksController
import {
  Controller,
  Post,
  Param,
  UseInterceptors,
  UploadedFile,
  ParseIntPipe,
  ParseFilePipe,
  MaxFileSizeValidator,
  FileTypeValidator,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { multerConfig } from './config/multer.config';

@Controller('books')
export class BooksController {
  @Post(':id/cover')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(FileInterceptor('file', multerConfig))
  async uploadCover(
    @Param('id', ParseIntPipe) id: number,
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({ maxSize: 5 * 1024 * 1024 }),
          new FileTypeValidator({ fileType: '.(jpg|jpeg|png)' }),
        ],
      }),
    )
    file: Express.Multer.File,
    @CurrentUser() user: any,
  ) {
    // בדוק בעלות
    const book = await this.booksService.getOne(id);
    if (book.ownerId !== user.userId) {
      throw new ForbiddenException('You can only upload covers for your own books');
    }

    return this.booksService.updateCover(id, file.filename);
  }

  @Get(':id/cover')
  async getCover(
    @Param('id', ParseIntPipe) id: number,
    @Res() res: Response,
  ) {
    const book = await this.booksService.getOne(id);
    if (!book.coverImage) {
      throw new NotFoundException('No cover image for this book');
    }

    return res.sendFile(book.coverImage, { root: './uploads/covers' });
  }
}

// 5. עדכן BooksService
async updateCover(id: number, filename: string) {
  const book = await this.getOne(id);

  // מחק תמונה ישנה אם קיימת
  if (book.coverImage) {
    const oldPath = `./uploads/covers/${book.coverImage}`;
    if (fs.existsSync(oldPath)) {
      fs.unlinkSync(oldPath);
    }
  }

  book.coverImage = filename;
  return this.bookRepository.save(book);
}

// 6. הגדר static files serving
// src/main.ts
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // Serve static files
  app.useStaticAssets(join(__dirname, '..', 'uploads'), {
    prefix: '/uploads/',
  });

  // ... rest of config
  await app.listen(3000);
}

// 7. צור uploads directory
mkdir -p uploads/covers
```

**בדיקה:**
```bash
# Login
TOKEN=$(curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"test","password":"test123"}' | jq -r .access_token)

# Upload cover
curl -X POST http://localhost:3000/books/1/cover \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@/path/to/image.jpg"

# Get cover
curl http://localhost:3000/books/1/cover --output cover.jpg

# או ישירות דרך static serving
curl http://localhost:3000/uploads/covers/book-cover-1234567890.jpg
```

---

### 1️⃣4️⃣ הוסף Swagger API Documentation

**דרישות:**
- Swagger UI ב-`/api/docs`
- Document כל endpoint
- Examples ל-DTOs
- Bearer auth configuration
- API versioning

**Steps:**
```typescript
// 1. התקן dependencies
npm install @nestjs/swagger

// 2. הגדר Swagger
// src/main.ts
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Swagger configuration
  const config = new DocumentBuilder()
    .setTitle('Books API')
    .setDescription('REST API for managing books with user authentication')
    .setVersion('1.0')
    .addTag('books', 'Book management endpoints')
    .addTag('auth', 'Authentication endpoints')
    .addTag('users', 'User management endpoints')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        name: 'JWT',
        description: 'Enter JWT token',
        in: 'header',
      },
      'JWT-auth',
    )
    .addApiKey(
      {
        type: 'apiKey',
        name: 'x-api-key',
        in: 'header',
        description: 'API Key for admin operations',
      },
      'api-key',
    )
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  await app.listen(3000);
  console.log(`Swagger docs available at http://localhost:3000/api/docs`);
}

// 3. Document DTOs
// src/books/dto/create-book.dto.ts
import { ApiProperty } from '@nestjs/swagger';

export class CreateBookDto {
  @ApiProperty({
    description: 'Title of the book',
    example: 'Clean Code',
    minLength: 3,
    maxLength: 200,
  })
  @IsString()
  @MinLength(3)
  @MaxLength(200)
  title: string;

  @ApiProperty({
    description: 'Author of the book',
    example: 'Robert C. Martin',
    minLength: 2,
    maxLength: 120,
  })
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  author: string;

  @ApiProperty({
    description: 'Publication year',
    example: 2008,
    minimum: 1000,
    maximum: 2025,
  })
  @IsInt()
  @Min(1000)
  @Max(2025)
  year: number;
}

// 4. Document Controllers
// src/books/books.controller.ts
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
  ApiParam,
  ApiSecurity,
} from '@nestjs/swagger';

@ApiTags('books')
@Controller('books')
export class BooksController {
  @Post()
  @UseGuards(RateLimitGuard)
  @ApiOperation({ summary: 'Create a new book' })
  @ApiResponse({
    status: 201,
    description: 'Book created successfully',
    type: BookEntity,
  })
  @ApiResponse({ status: 400, description: 'Invalid input' })
  @ApiResponse({ status: 429, description: 'Too many requests' })
  async create(@Body() dto: CreateBookDto) {
    return this.booksService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'List all books with optional search and pagination' })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({ name: 'offset', required: false, type: Number, example: 0 })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 10 })
  @ApiResponse({
    status: 200,
    description: 'List of books',
    type: [BookEntity],
  })
  async list(@Query() query: ListBooksQueryDto) {
    return this.booksService.list(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a single book by ID' })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  @ApiResponse({ status: 200, description: 'Book found', type: BookEntity })
  @ApiResponse({ status: 404, description: 'Book not found' })
  async getOne(@Param('id', ParseIntPipe) id: number) {
    return this.booksService.getOne(id);
  }

  @Put(':id')
  @UseGuards(ApiKeyGuard)
  @ApiSecurity('api-key')
  @ApiOperation({ summary: 'Update a book (requires API key)' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Book updated', type: BookEntity })
  @ApiResponse({ status: 401, description: 'Unauthorized - invalid API key' })
  @ApiResponse({ status: 404, description: 'Book not found' })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateBookDto,
  ) {
    return this.booksService.updateOne(id, dto);
  }

  @Delete(':id')
  @UseGuards(ApiKeyGuard)
  @ApiSecurity('api-key')
  @ApiOperation({ summary: 'Delete a book (requires API key)' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Book deleted' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Book not found' })
  async delete(@Param('id', ParseIntPipe) id: number) {
    return this.booksService.deleteOne(id);
  }
}

// 5. Document Auth Controller
// src/auth/auth.controller.ts
@ApiTags('auth')
@Controller('auth')
export class AuthController {
  @Post('register')
  @ApiOperation({ summary: 'Register a new user' })
  @ApiResponse({ status: 201, description: 'User registered successfully' })
  @ApiResponse({ status: 409, description: 'Username already exists' })
  async register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Post('login')
  @ApiOperation({ summary: 'Login and get JWT token' })
  @ApiResponse({
    status: 200,
    description: 'Login successful',
    schema: {
      properties: {
        access_token: { type: 'string', example: 'eyJhbGc...' },
      },
    },
  })
  @ApiResponse({ status: 401, description: 'Invalid credentials' })
  async login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @Get('profile')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Get current user profile (requires JWT)' })
  @ApiResponse({ status: 200, description: 'User profile' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  getProfile(@CurrentUser() user: any) {
    return user;
  }
}

// 6. Document Entity
// src/books/entities/book.entity.ts
import { ApiProperty } from '@nestjs/swagger';

@Entity()
export class BookEntity {
  @ApiProperty({ example: 1 })
  @PrimaryGeneratedColumn()
  id: number;

  @ApiProperty({ example: 'Clean Code' })
  @Column()
  title: string;

  @ApiProperty({ example: 'Robert C. Martin' })
  @Column()
  author: string;

  @ApiProperty({ example: 2008 })
  @Column()
  year: number;

  @ApiProperty({ example: '2024-01-15T10:30:00.000Z' })
  @CreateDateColumn()
  createdAt: Date;
}
```

**בדיקה:**
```bash
# הפעל את השרת
npm run start:dev

# גש ל-Swagger UI
open http://localhost:3000/api/docs

# או curl
curl http://localhost:3000/api/docs-json
```

**Swagger UI Features:**
- 📄 אוטומטית מייצר UI
- 🧪 "Try it out" לבדיקת endpoints
- 🔐 Authorize button ל-JWT
- 📝 דוגמאות ל-request/response
- 📥 Export OpenAPI spec

---

### 1️⃣5️⃣ Production Ready - Docker + Health Checks + Graceful Shutdown

**דרישות:**
- Dockerfile multi-stage
- docker-compose עם SQLite/PostgreSQL
- Health check endpoint
- Graceful shutdown
- Environment validation

**Steps:**
```typescript
// 1. צור Dockerfile
// Dockerfile
FROM node:18-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./
RUN npm ci

# Copy source
COPY . .

# Build
RUN npm run build

# Production stage
FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./
RUN npm ci --only=production

# Copy built app
COPY --from=builder /app/dist ./dist

# Create non-root user
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nestjs -u 1001
USER nestjs

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3000/health', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})"

# Start
CMD ["node", "dist/main"]

// 2. צור docker-compose.yml
version: '3.8'

services:
  app:
    build: .
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
      - PORT=3000
      - JWT_SECRET=${JWT_SECRET:-production-secret-change-me}
      - DATABASE_TYPE=postgres
      - DATABASE_HOST=db
      - DATABASE_PORT=5432
      - DATABASE_USER=postgres
      - DATABASE_PASSWORD=postgres
      - DATABASE_NAME=books
    depends_on:
      - db
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "wget", "--quiet", "--tries=1", "--spider", "http://localhost:3000/health"]
      interval: 30s
      timeout: 10s
      retries: 3
      start_period: 40s

  db:
    image: postgres:15-alpine
    environment:
      - POSTGRES_USER=postgres
      - POSTGRES_PASSWORD=postgres
      - POSTGRES_DB=books
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 10s
      timeout: 5s
      retries: 5

volumes:
  postgres_data:

// 3. צור Health Check
// src/health/health.controller.ts
import { Controller, Get } from '@nestjs/common';
import {
  HealthCheck,
  HealthCheckService,
  TypeOrmHealthIndicator,
  MemoryHealthIndicator,
  DiskHealthIndicator,
} from '@nestjs/terminus';

@Controller('health')
export class HealthController {
  constructor(
    private health: HealthCheckService,
    private db: TypeOrmHealthIndicator,
    private memory: MemoryHealthIndicator,
    private disk: DiskHealthIndicator,
  ) {}

  @Get()
  @HealthCheck()
  check() {
    return this.health.check([
      () => this.db.pingCheck('database'),
      () => this.memory.checkHeap('memory_heap', 150 * 1024 * 1024),
      () => this.memory.checkRSS('memory_rss', 150 * 1024 * 1024),
      () => this.disk.checkStorage('storage', {
        path: '/',
        thresholdPercent: 0.9
      }),
    ]);
  }
}

// src/health/health.module.ts
import { Module } from '@nestjs/common';
import { TerminusModule } from '@nestjs/terminus';
import { HealthController } from './health.controller';

@Module({
  imports: [TerminusModule],
  controllers: [HealthController],
})
export class HealthModule {}

// 4. Environment Validation
// src/config/env.validation.ts
import { plainToInstance } from 'class-transformer';
import { IsEnum, IsNumber, IsString, validateSync } from 'class-validator';

enum Environment {
  Development = 'development',
  Production = 'production',
  Test = 'test',
}

class EnvironmentVariables {
  @IsEnum(Environment)
  NODE_ENV: Environment = Environment.Development;

  @IsNumber()
  PORT: number = 3000;

  @IsString()
  JWT_SECRET: string;

  @IsString()
  DATABASE_TYPE: string = 'sqlite';

  @IsString()
  DATABASE_HOST?: string;

  @IsNumber()
  DATABASE_PORT?: number;
}

export function validate(config: Record<string, unknown>) {
  const validatedConfig = plainToInstance(
    EnvironmentVariables,
    config,
    { enableImplicitConversion: true },
  );

  const errors = validateSync(validatedConfig, {
    skipMissingProperties: false
  });

  if (errors.length > 0) {
    throw new Error(errors.toString());
  }
  return validatedConfig;
}

// 5. עדכן AppModule
import { ConfigModule } from '@nestjs/config';
import { validate } from './config/env.validation';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate,
    }),
    HealthModule,
    // ... other modules
  ],
})

// 6. Graceful Shutdown
// src/main.ts
async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Enable shutdown hooks
  app.enableShutdownHooks();

  // Graceful shutdown
  process.on('SIGTERM', async () => {
    console.log('SIGTERM received, closing server gracefully...');
    await app.close();
  });

  process.on('SIGINT', async () => {
    console.log('SIGINT received, closing server gracefully...');
    await app.close();
  });

  await app.listen(process.env.PORT || 3000);
  console.log(`Application is running on: ${await app.getUrl()}`);
}

// 7. התקן dependencies
npm install @nestjs/terminus @nestjs/config class-validator class-transformer
npm install joi # אופציונלי - לvalidation נוסף

// 8. צור .dockerignore
node_modules
dist
*.log
.git
.env
.vscode
```

**בדיקה:**
```bash
# Build and run with Docker
docker-compose up --build

# Check health
curl http://localhost:3000/health

# Test app
curl http://localhost:3000/books

# View logs
docker-compose logs -f app

# Graceful shutdown
docker-compose down

# Production build
docker build -t books-api:latest .
docker run -p 3000:3000 -e JWT_SECRET=my-secret books-api:latest
```

**Production Checklist:**
- ✅ Multi-stage Docker build
- ✅ Health checks
- ✅ Graceful shutdown
- ✅ Environment validation
- ✅ Non-root user
- ✅ Database with persistence
- ✅ Logging
- ✅ Error handling

---

## 🎓 Summary

זהו! 15 שאלות מגוונות שמכסות:
- **Junior-Mid**: CRUD, validation, relations, guards
- **Mid**: Security, caching, roles, logging, pagination
- **Senior**: Testing, documentation, file upload, production deployment

**טיפים אחרונים:**
1. התחל פשוט ושפר
2. תמיד הוסף error handling
3. דבר בזמן שאתה כותב
4. בדוק את הקוד שלך
5. שאל שאלות!

בהצלחה בראיון! 🚀
