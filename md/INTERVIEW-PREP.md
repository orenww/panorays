# 🎯 הכנה לראיון Live Coding - NestJS

## 📋 סיכום פרויקט books-live

### סקירה כללית
REST API לניהול ספרים עם מערכת אימות משתמשים, נבנה עם NestJS, TypeORM ו-SQLite.

---

## 🏗️ ארכיטקטורה ומבנה

### Modules (3)
```
📦 AppModule (Root)
├── 📚 BooksModule - ניהול ספרים
├── 🔐 AuthModule - אימות והרשמה
└── 👤 UsersModule - ניהול משתמשים
```

### Entities

**BookEntity** ([src/books/entities/book.entity.ts](src/books/entities/book.entity.ts))
```typescript
{
  id: number
  title: string
  author: string
  year: number
  createdAt: Date
}
```

**UserEntity** ([src/users/user-entity.ts](src/users/user-entity.ts))
```typescript
{
  id: number
  username: string (unique)
  password: string (@Exclude)
}
```

---

## 🔌 API Endpoints

### Books
| Method | Endpoint | Guard | תיאור |
|--------|----------|-------|-------|
| POST | `/books` | RateLimitGuard | יצירת ספר חדש |
| GET | `/books` | - | רשימת ספרים (חיפוש + פגינציה) |
| GET | `/books/:id` | - | קבלת ספר לפי ID |
| PUT | `/books/:id` | ApiKeyGuard | עדכון ספר |
| DELETE | `/books/:id` | ApiKeyGuard | מחיקת ספר |

**Query Parameters ל-GET /books:**
- `search` - חיפוש בכותרת/סופר
- `offset` - offset לפגינציה (>=0)
- `limit` - מספר תוצאות (1-100)

### Authentication
| Method | Endpoint | Guard | תיאור |
|--------|----------|-------|-------|
| POST | `/auth/register` | - | רישום משתמש חדש |
| POST | `/auth/login` | - | התחברות + קבלת JWT |
| GET | `/auth/profile` | JwtAuthGuard | קבלת פרופיל משתמש |

---

## 🛡️ Security & Guards

### 1. JwtAuthGuard
**קובץ:** [src/auth/guards/jwt-auth.guard.ts](src/auth/guards/jwt-auth.guard.ts)
- מאמת JWT token מה-header
- Secret: `process.env.JWT_SECRET` או `'fallback-secret'`
- Token expires: 60 דקות
- ⚠️ **Implementation חלקית** - תמיד מחזיר true

### 2. ApiKeyGuard
**קובץ:** [src/books/guards/api-key.guard.ts](src/books/guards/api-key.guard.ts)
- בודק `x-api-key` header
- Expected value: `'secret-key-123'`
- ⚠️ **Hardcoded** - צריך להעביר ל-env var

### 3. RateLimitGuard
**קובץ:** [src/books/guards/rate-limit.guard.ts](src/books/guards/rate-limit.guard.ts)
- In-memory IP-based rate limiting
- מגבלה: 2 requests ל-10 שניות
- מחזיר 429 TOO_MANY_REQUESTS
- ⚠️ **In-memory** - לא מתאים למספר instances

---

## ✅ Validation

### Global ValidationPipe
**קובץ:** [src/main.ts](src/main.ts:10-15)
```typescript
app.useGlobalPipes(new ValidationPipe({
  whitelist: true,              // מסיר שדות שלא הוגדרו
  forbidNonWhitelisted: true,   // זורק error על שדות לא מוכרים
  transform: true,              // המרה אוטומטית של types
  transformOptions: {
    enableImplicitConversion: true
  }
}));
```

### DTOs עם Validators

**CreateBookDto** ([src/books/dto/create-book.dto.ts](src/books/dto/create-book.dto.ts))
```typescript
- title: @IsString(), @MinLength(3), @MaxLength(200)
- author: @IsString(), @MinLength(2), @MaxLength(120)
- year: @IsInt(), @Min(1000), @Max(2025)
```

**UpdateBookDto** ([src/books/dto/update-book.dto.ts](src/books/dto/update-book.dto.ts))
```typescript
- כל השדות optional
- אותם validators כמו CreateBookDto
```

**LoginDto & RegisterDto**
```typescript
- username: @IsString(), @MinLength(3)
- password: @IsString(), @MinLength(6)
```

---

## 🗄️ Database

### Configuration
**קובץ:** [src/app.module.ts](src/app.module.ts:11-18)
```typescript
TypeOrmModule.forRoot({
  type: 'sqlite',
  database: 'books.db',
  entities: [BookEntity, UserEntity],
  synchronize: true  // ⚠️ רק לפיתוח!
})
```

### Repository Pattern
```typescript
// ב-Service
constructor(
  @InjectRepository(BookEntity)
  private bookRepository: Repository<BookEntity>
) {}

// שימוש
await this.bookRepository.save(book);
await this.bookRepository.findOne({ where: { id } });
```

### QueryBuilder לחיפוש
**קובץ:** [src/books/books.service.ts](src/books/books.service.ts:35-51)
```typescript
const qb = this.bookRepository.createQueryBuilder('book');

if (search) {
  qb.where('LOWER(book.title) LIKE LOWER(:search)',
    { search: `%${search}%` })
    .orWhere('LOWER(book.author) LIKE LOWER(:search)',
    { search: `%${search}%` });
}

return qb.skip(offset).take(limit).getMany();
```

---

## 🎨 Patterns & Best Practices

### 1. Module Organization
כל feature הוא module עצמאי עם:
- Controller (routes)
- Service (business logic)
- DTOs (validation)
- Entities (database models)
- Guards (security)

### 2. Dependency Injection
```typescript
// Constructor injection
constructor(
  private readonly usersService: UsersService,
  private readonly jwtService: JwtService,
) {}
```

### 3. Exception Handling
```typescript
// ב-Services
if (!book) {
  throw new NotFoundException('Book not found');
}

if (existingUser) {
  throw new ConflictException('Username already exists');
}
```

### 4. Data Serialization
```typescript
// ב-Entity
@Exclude()
password: string;

// ב-main.ts
app.useGlobalInterceptors(new ClassSerializerInterceptor(reflector));
```

---

## ⚠️ נקודות לשיפור (Perfect for Interview!)

### 1. אבטחה
- ❌ סיסמאות לא מוצפנות - **צריך bcrypt**
- ❌ API key hardcoded - **צריך env variable**
- ❌ JWT secret fallback - **צריך validation**
- ❌ JwtAuthGuard לא מושלם - **צריך תיקון**

### 2. Scalability
- ❌ Rate limiting in-memory - **צריך Redis**
- ❌ אין caching - **צריך Redis**
- ❌ אין logging מסודר - **צריך Winston**

### 3. Features
- ❌ אין קשר Users ↔ Books
- ❌ אין roles (admin/user)
- ❌ אין file upload
- ❌ אין refresh tokens

### 4. Testing
- ❌ רק test אחד - **צריך coverage**
- ❌ אין E2E tests מקיפים
- ❌ אין integration tests

---

## 📚 נושאים חשובים לחזרה

### NestJS Core Concepts

**1. Modules**
```typescript
@Module({
  imports: [TypeOrmModule.forFeature([BookEntity])],
  controllers: [BooksController],
  providers: [BooksService],
  exports: [BooksService]  // Export לשימוש במודולים אחרים
})
```

**2. Controllers**
```typescript
@Controller('books')
export class BooksController {
  @Post()
  @UseGuards(RateLimitGuard)
  async create(@Body() dto: CreateBookDto) {
    return this.booksService.create(dto);
  }
}
```

**3. Services**
```typescript
@Injectable()
export class BooksService {
  constructor(
    @InjectRepository(BookEntity)
    private repo: Repository<BookEntity>
  ) {}
}
```

**4. Guards**
```typescript
@Injectable()
export class ApiKeyGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    return request.headers['x-api-key'] === 'secret-key-123';
  }
}
```

### TypeORM Essentials

**Find Operations**
```typescript
// Simple find
findOne({ where: { id } })
findOneBy({ username })
find({ where: { year: 2024 } })

// With relations
findOne({ where: { id }, relations: ['owner'] })

// QueryBuilder
createQueryBuilder('book')
  .where('book.year > :year', { year: 2000 })
  .orderBy('book.createdAt', 'DESC')
  .getMany()
```

**Relations**
```typescript
// One-to-Many
@Entity()
class User {
  @OneToMany(() => Book, book => book.owner)
  books: Book[];
}

@Entity()
class Book {
  @ManyToOne(() => User, user => user.books)
  owner: User;
}
```

### JWT Authentication Flow

```
1. Register: POST /auth/register
   └─> UsersService.create() → שמירה ב-DB

2. Login: POST /auth/login
   └─> מצא משתמש → בדוק סיסמה → צור JWT

3. Protected Route: GET /auth/profile
   └─> JwtStrategy.validate() → הוסף user ל-request
```

---

## 🧪 Testing Patterns

### Unit Test Example
```typescript
describe('BooksService', () => {
  let service: BooksService;
  let repo: Repository<BookEntity>;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        BooksService,
        {
          provide: getRepositoryToken(BookEntity),
          useValue: {
            save: jest.fn(),
            findOne: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<BooksService>(BooksService);
    repo = module.get(getRepositoryToken(BookEntity));
  });

  it('should create a book', async () => {
    const dto = { title: 'Test', author: 'Author', year: 2024 };
    jest.spyOn(repo, 'save').mockResolvedValue(dto as any);

    const result = await service.create(dto);
    expect(result).toEqual(dto);
  });
});
```

### E2E Test Example
```typescript
describe('Books (e2e)', () => {
  let app: INestApplication;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = module.createNestApplication();
    await app.init();
  });

  it('/books (POST)', () => {
    return request(app.getHttpServer())
      .post('/books')
      .send({ title: 'Test', author: 'Author', year: 2024 })
      .expect(201);
  });
});
```

---

## 💡 Tips לראיון

### לפני שכותבים קוד
1. ✅ **הבן את הדרישה** - קרא שוב ושאל שאלות
2. ✅ **תכנן** - איזה files צריך? איזה modules?
3. ✅ **חשוב על edge cases** - מה אם הקלט ריק? מה אם לא נמצא?

### בזמן כתיבה
1. ✅ **דבר** - הסבר מה אתה עושה
2. ✅ **התחל פשוט** - עבוד, ואז שפר
3. ✅ **Validation תמיד** - כל DTO עם decorators
4. ✅ **Error handling** - try/catch או throw exceptions
5. ✅ **Type safety** - השתמש ב-TypeScript נכון

### אחרי הקוד
1. ✅ **בדוק** - הרץ עם Postman/curl
2. ✅ **Refactor** - האם הקוד נקי?
3. ✅ **שאל** - "מה עוד תרצו שאשפר?"

---

## 🎓 נושאים נוספים לדעת

### Decorators נפוצים
```typescript
// Parameter decorators
@Body(), @Param(), @Query(), @Headers()
@Req(), @Res()
@User() // Custom decorator

// Route decorators
@Get(), @Post(), @Put(), @Delete(), @Patch()
@HttpCode(204)

// Class decorators
@Controller(), @Injectable()
@UseGuards(), @UseInterceptors()
```

### Pipes
```typescript
// Built-in
ValidationPipe, ParseIntPipe, ParseBoolPipe

// Custom
@Injectable()
export class CustomPipe implements PipeTransform {
  transform(value: any, metadata: ArgumentMetadata) {
    // validation logic
    return value;
  }
}
```

### Interceptors
```typescript
@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler) {
    console.log('Before...');
    return next.handle().pipe(
      tap(() => console.log('After...'))
    );
  }
}
```

### Custom Decorators
```typescript
// Create
export const CurrentUser = createParamDecorator(
  (data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    return request.user;
  },
);

// Use
@Get('profile')
getProfile(@CurrentUser() user: User) {
  return user;
}
```

---

## 🚀 הכנת סביבה לראיון

### Prerequisites
```bash
# בדוק גרסאות
node --version  # >= 18
npm --version

# התקן dependencies
cd books-live
npm install

# הרץ את האפליקציה
npm run start:dev

# Test endpoints
curl http://localhost:3000
```

### Tools מומלצים
- **VS Code** עם Extensions:
  - ESLint
  - Prettier
  - Thunder Client / REST Client
- **Postman** או **Insomnia**
- **DB Browser for SQLite**

### Environment Setup
```bash
# צור .env file
echo "JWT_SECRET=your-super-secret-key" > .env
echo "PORT=3000" >> .env
echo "API_KEY=your-api-key" >> .env
```

---

## ✨ Good Luck!

זכור:
- 🎯 **איכות > מהירות** - קוד עובד וטוב עדיף על קוד מהיר ושבור
- 💬 **תקשורת** - דבר ושאל שאלות
- 🐛 **Debugging** - אל תפחד לעצור ולתקן
- 😊 **תהיה רגוע** - אתה יודע את זה!

בהצלחה בראיון! 🚀
