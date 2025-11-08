# 🎮 המדריך המלא לכתיבת Controllers & Services

## 🎯 מה נלמד פה

כל הדרכים "הרגילות" לכתוב controllers ו-services שתראה בעבודה יום-יומית ובראיונות.

---

# 📡 CONTROLLERS - קבלת Input

## 1️⃣ Query Parameters - @Query()

### מתי משתמשים?

- חיפוש, פילטור, מיון
- פגינציה (offset, limit, page)
- אופציונלי - לא חובה לשלוח

### דוגמאות

#### פשוט - query אחד

```typescript
@Get('search')
search(@Query('term') term: string) {
  return this.service.search(term);
}

// GET /books/search?term=typescript
```

#### מרובה - כמה queries

```typescript
@Get()
findAll(
  @Query('search') search: string,
  @Query('category') category: string,
  @Query('minPrice') minPrice: number,
) {
  return this.service.findAll(search, category, minPrice);
}

// GET /books?search=clean&category=tech&minPrice=50
```

#### עם DTO - הכי מומלץ!

```typescript
// query.dto.ts
export class FindBooksQueryDto {
  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Type(() => Number)  // חשוב! query strings הם תמיד strings
  minPrice?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Type(() => Number)
  offset?: number = 0;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  @Type(() => Number)
  limit?: number = 10;
}

// controller
@Get()
findAll(@Query() query: FindBooksQueryDto) {
  return this.service.findAll(query);
}

// GET /books?search=typescript&minPrice=50&offset=0&limit=10
```

#### Query עם Array

```typescript
// DTO
export class FindBooksQueryDto {
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @Type(() => String)
  tags?: string[];
}

// Controller
@Get()
findAll(@Query() query: FindBooksQueryDto) {
  return this.service.findAll(query);
}

// GET /books?tags=typescript&tags=nodejs&tags=nestjs
// או
// GET /books?tags=typescript,nodejs,nestjs
```

---

## 2️⃣ Path Parameters - @Param()

### מתי משתמשים?

- זיהוי resource ספציפי (ID)
- חלק מהנתיב עצמו
- חובה - לא אופציונלי

### דוגמאות

#### פשוט - param אחד

```typescript
@Get(':id')
findOne(@Param('id') id: string) {
  return this.service.findOne(+id);  // המר לnumber
}

// GET /books/5
```

#### עם ParseIntPipe - מומלץ!

```typescript
@Get(':id')
findOne(@Param('id', ParseIntPipe) id: number) {
  return this.service.findOne(id);  // כבר number!
}

// GET /books/5 ✅
// GET /books/abc ❌ 400 Bad Request
```

#### מרובה - כמה params

```typescript
@Get(':categoryId/books/:bookId')
findBookInCategory(
  @Param('categoryId', ParseIntPipe) categoryId: number,
  @Param('bookId', ParseIntPipe) bookId: number,
) {
  return this.service.findBookInCategory(categoryId, bookId);
}

// GET /categories/3/books/15
```

#### עם DTO - לvalidation מורכב

```typescript
// param.dto.ts
export class BookParamDto {
  @IsInt()
  @Min(1)
  @Type(() => Number)
  id: number;
}

// controller
@Get(':id')
findOne(@Param() params: BookParamDto) {
  return this.service.findOne(params.id);
}
```

#### Param + Query ביחד

```typescript
@Get(':id/reviews')
getReviews(
  @Param('id', ParseIntPipe) bookId: number,
  @Query('rating') minRating?: number,
  @Query('limit', new DefaultValuePipe(10), ParseIntPipe) limit?: number,
) {
  return this.service.getReviews(bookId, minRating, limit);
}

// GET /books/5/reviews?rating=4&limit=20
```

---

## 3️⃣ Request Body - @Body()

### מתי משתמשים?

- POST - יצירת resource חדש
- PUT/PATCH - עדכון resource קיים
- נתונים מורכבים (objects, arrays)

### דוגמאות

#### פשוט - body שלם

```typescript
// create-book.dto.ts
export class CreateBookDto {
  @IsString()
  @MinLength(3)
  @MaxLength(200)
  title: string;

  @IsString()
  @MinLength(2)
  @MaxLength(100)
  author: string;

  @IsInt()
  @Min(1000)
  @Max(2025)
  year: number;

  @IsOptional()
  @IsString()
  description?: string;
}

// controller
@Post()
create(@Body() dto: CreateBookDto) {
  return this.service.create(dto);
}

// POST /books
// Body: { "title": "Clean Code", "author": "Martin", "year": 2008 }
```

#### שדה בודד מהbody

```typescript
@Post()
create(
  @Body('title') title: string,
  @Body('author') author: string,
  @Body('year', ParseIntPipe) year: number,
) {
  return this.service.create({ title, author, year });
}
```

#### Body + Param

```typescript
// update-book.dto.ts
export class UpdateBookDto {
  @IsOptional()
  @IsString()
  @MinLength(3)
  title?: string;

  @IsOptional()
  @IsString()
  author?: string;

  @IsOptional()
  @IsInt()
  year?: number;
}

// controller
@Put(':id')
update(
  @Param('id', ParseIntPipe) id: number,
  @Body() dto: UpdateBookDto,
) {
  return this.service.update(id, dto);
}

// PUT /books/5
// Body: { "title": "New Title" }
```

#### Body עם nested objects

```typescript
// create-book.dto.ts
class AuthorDto {
  @IsString()
  name: string;

  @IsEmail()
  email: string;
}

export class CreateBookDto {
  @IsString()
  title: string;

  @ValidateNested()
  @Type(() => AuthorDto)
  author: AuthorDto;

  @IsArray()
  @IsString({ each: true })
  tags: string[];
}

// POST /books
// Body: {
//   "title": "Book",
//   "author": { "name": "John", "email": "john@example.com" },
//   "tags": ["typescript", "nodejs"]
// }
```

---

## 4️⃣ Headers - @Headers()

### מתי משתמשים?

- Authorization tokens
- Content-Type
- Custom headers (API keys)

```typescript
@Get()
findAll(
  @Headers('authorization') auth: string,
  @Headers('x-api-key') apiKey: string,
) {
  return this.service.findAll(auth, apiKey);
}

// Headers:
// Authorization: Bearer eyJhbG...
// x-api-key: secret-key-123
```

---

## 5️⃣ User מה-Request (Custom Decorator)

### מתי משתמשים?

- אחרי authentication
- צריך את המשתמש המחובר

```typescript
// קודם צור decorator
// decorators/current-user.decorator.ts
export const CurrentUser = createParamDecorator(
  (data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    return request.user;
  },
);

// controller
@Post()
@UseGuards(JwtAuthGuard)
create(
  @Body() dto: CreateBookDto,
  @CurrentUser() user: any,
) {
  return this.service.create(dto, user.id);
}
```

---

## 6️⃣ שילובים נפוצים

### GET עם Query + Param

```typescript
@Get(':categoryId/items')
getItems(
  @Param('categoryId', ParseIntPipe) categoryId: number,
  @Query() query: PaginationDto,
) {
  return this.service.getItems(categoryId, query);
}

// GET /categories/3/items?offset=0&limit=10
```

### POST עם Body + User

```typescript
@Post()
@UseGuards(JwtAuthGuard)
create(
  @Body() dto: CreateDto,
  @CurrentUser() user: User,
) {
  return this.service.create(dto, user.id);
}

// POST /books
// Headers: Authorization: Bearer ...
// Body: { ... }
```

### PUT עם Param + Body + User

```typescript
@Put(':id')
@UseGuards(JwtAuthGuard)
update(
  @Param('id', ParseIntPipe) id: number,
  @Body() dto: UpdateDto,
  @CurrentUser() user: User,
) {
  return this.service.update(id, dto, user.id);
}

// PUT /books/5
// Headers: Authorization: Bearer ...
// Body: { "title": "Updated" }
```

### GET עם הכל ביחד

```typescript
@Get(':userId/books/:bookId')
getBookDetails(
  @Param('userId', ParseIntPipe) userId: number,
  @Param('bookId', ParseIntPipe) bookId: number,
  @Query('includeReviews', ParseBoolPipe) includeReviews: boolean = false,
  @Headers('accept-language') language: string = 'en',
) {
  return this.service.getBookDetails(userId, bookId, includeReviews, language);
}

// GET /users/10/books/5?includeReviews=true
// Headers: Accept-Language: he
```

---

# 🔧 SERVICES - Business Logic

## 1️⃣ CRUD בסיסי

### Create

```typescript
@Injectable()
export class BooksService {
  constructor(
    @InjectRepository(BookEntity)
    private repo: Repository<BookEntity>,
  ) {}

  async create(dto: CreateBookDto) {
    const book = this.repo.create(dto);
    return this.repo.save(book);
  }
}
```

### Read - Single

```typescript
async findOne(id: number) {
  const book = await this.repo.findOne({ where: { id } });
  if (!book) {
    throw new NotFoundException(`Book with ID ${id} not found`);
  }
  return book;
}
```

### Read - Multiple

```typescript
async findAll() {
  return this.repo.find();
}
```

### Update

```typescript
async update(id: number, dto: UpdateBookDto) {
  const book = await this.findOne(id);  // בדוק שקיים
  Object.assign(book, dto);
  return this.repo.save(book);
}
```

### Delete

```typescript
async remove(id: number) {
  const book = await this.findOne(id);
  await this.repo.remove(book);
}

// או

async remove(id: number) {
  const result = await this.repo.delete(id);
  if (result.affected === 0) {
    throw new NotFoundException(`Book with ID ${id} not found`);
  }
}
```

---

## 2️⃣ Filtering & Search

### עם Query Parameters

```typescript
async findAll(query: FindBooksQueryDto) {
  const qb = this.repo.createQueryBuilder('book');

  // Search
  if (query.search) {
    qb.where('LOWER(book.title) LIKE LOWER(:search)', {
      search: `%${query.search}%`,
    }).orWhere('LOWER(book.author) LIKE LOWER(:search)', {
      search: `%${query.search}%`,
    });
  }

  // Category filter
  if (query.category) {
    qb.andWhere('book.category = :category', { category: query.category });
  }

  // Price range
  if (query.minPrice !== undefined) {
    qb.andWhere('book.price >= :minPrice', { minPrice: query.minPrice });
  }
  if (query.maxPrice !== undefined) {
    qb.andWhere('book.price <= :maxPrice', { maxPrice: query.maxPrice });
  }

  // Pagination
  qb.skip(query.offset).take(query.limit);

  // Sort
  if (query.sortBy) {
    qb.orderBy(`book.${query.sortBy}`, query.sortOrder || 'ASC');
  }

  return qb.getMany();
}
```

### עם find options (פשוט יותר)

```typescript
async findAll(query: FindBooksQueryDto) {
  const where: any = {};

  if (query.category) {
    where.category = query.category;
  }

  if (query.year) {
    where.year = query.year;
  }

  return this.repo.find({
    where,
    skip: query.offset,
    take: query.limit,
    order: {
      createdAt: 'DESC',
    },
  });
}
```

---

## 3️⃣ Relations

### ManyToOne - קריאת relation

```typescript
async findOne(id: number) {
  const book = await this.repo.findOne({
    where: { id },
    relations: ['author', 'category'],  // טען גם את הrelations
  });

  if (!book) {
    throw new NotFoundException();
  }

  return book;
}
```

### OneToMany - קריאת items קשורים

```typescript
async getBooksWithReviews(bookId: number) {
  return this.repo.findOne({
    where: { id: bookId },
    relations: ['reviews', 'reviews.user'],  // nested relations
  });
}
```

### יצירה עם Relation

```typescript
async createBook(dto: CreateBookDto, userId: number) {
  const book = this.repo.create({
    ...dto,
    owner: { id: userId },  // קישור לuser קיים
  });
  return this.repo.save(book);
}

// או

async createBook(dto: CreateBookDto, userId: number) {
  const book = this.repo.create(dto);
  book.ownerId = userId;  // אם יש column ישיר
  return this.repo.save(book);
}
```

---

## 4️⃣ Business Logic נפוצה

### Validation עסקית

```typescript
async create(dto: CreateBookDto) {
  // בדוק duplicates
  const existing = await this.repo.findOne({
    where: { title: dto.title, author: dto.author },
  });

  if (existing) {
    throw new ConflictException('Book already exists');
  }

  const book = this.repo.create(dto);
  return this.repo.save(book);
}
```

### חישובים

```typescript
async calculateTotalPrice(bookIds: number[]) {
  const books = await this.repo.findByIds(bookIds);

  const total = books.reduce((sum, book) => sum + book.price, 0);

  return {
    books,
    subtotal: total,
    tax: total * 0.17,
    total: total * 1.17,
  };
}
```

### בדיקת הרשאות

```typescript
async update(id: number, dto: UpdateBookDto, userId: number) {
  const book = await this.findOne(id);

  // בדוק שהמשתמש הוא הבעלים
  if (book.ownerId !== userId) {
    throw new ForbiddenException('You can only update your own books');
  }

  Object.assign(book, dto);
  return this.repo.save(book);
}
```

### פעולות מרובות (Transaction)

```typescript
async transferBook(bookId: number, fromUserId: number, toUserId: number) {
  return this.repo.manager.transaction(async (manager) => {
    const book = await manager.findOne(BookEntity, {
      where: { id: bookId },
    });

    if (!book) {
      throw new NotFoundException();
    }

    if (book.ownerId !== fromUserId) {
      throw new ForbiddenException();
    }

    // עדכן בעלות
    book.ownerId = toUserId;
    await manager.save(book);

    // רשום היסטוריה
    const history = manager.create(HistoryEntity, {
      bookId,
      fromUserId,
      toUserId,
      transferredAt: new Date(),
    });
    await manager.save(history);

    return book;
  });
}
```

---

## 5️⃣ Patterns נפוצים

### Soft Delete

```typescript
async softDelete(id: number) {
  const book = await this.findOne(id);
  book.deletedAt = new Date();
  return this.repo.save(book);
}

async findAll() {
  return this.repo.find({
    where: { deletedAt: IsNull() },  // רק לא מחוקים
  });
}
```

### Pagination עם Metadata

```typescript
async findAll(query: PaginationDto) {
  const [data, total] = await this.repo.findAndCount({
    skip: query.offset,
    take: query.limit,
  });

  return {
    data,
    meta: {
      total,
      offset: query.offset,
      limit: query.limit,
      hasMore: query.offset + query.limit < total,
    },
  };
}
```

### Incremental Update

```typescript
async incrementViews(id: number) {
  await this.repo.increment({ id }, 'views', 1);
  return this.findOne(id);
}

async decrementStock(id: number, quantity: number) {
  const book = await this.findOne(id);

  if (book.stock < quantity) {
    throw new BadRequestException('Not enough stock');
  }

  await this.repo.decrement({ id }, 'stock', quantity);
  return this.findOne(id);
}
```

### Bulk Operations

```typescript
async createMany(dtos: CreateBookDto[]) {
  const books = dtos.map(dto => this.repo.create(dto));
  return this.repo.save(books);
}

async updateMany(ids: number[], updates: Partial<BookEntity>) {
  await this.repo.update({ id: In(ids) }, updates);
  return this.repo.findByIds(ids);
}

async deleteMany(ids: number[]) {
  const result = await this.repo.delete({ id: In(ids) });
  return { deleted: result.affected };
}
```

---

## 6️⃣ Error Handling הנכון

### Basic Pattern

```typescript
async findOne(id: number) {
  try {
    const book = await this.repo.findOne({ where: { id } });

    if (!book) {
      throw new NotFoundException(`Book with ID ${id} not found`);
    }

    return book;
  } catch (error) {
    if (error instanceof NotFoundException) {
      throw error;  // זרוק שוב NestJS exceptions
    }
    // Log unexpected errors
    console.error('Unexpected error:', error);
    throw new InternalServerErrorException('Something went wrong');
  }
}
```

### Database Errors

```typescript
async create(dto: CreateBookDto) {
  try {
    const book = this.repo.create(dto);
    return await this.repo.save(book);
  } catch (error) {
    // Duplicate key (SQLite/Postgres)
    if (error.code === 'SQLITE_CONSTRAINT' || error.code === '23505') {
      throw new ConflictException('Book with this title already exists');
    }

    throw new InternalServerErrorException('Failed to create book');
  }
}
```

---

## 7️⃣ Response Formatting

### Simple Response

```typescript
async create(dto: CreateBookDto) {
  const book = await this.repo.save(this.repo.create(dto));
  return book;  // NestJS יסדר את הJSON
}
```

### Custom Response

```typescript
async create(dto: CreateBookDto) {
  const book = await this.repo.save(this.repo.create(dto));
  return {
    success: true,
    data: book,
    message: 'Book created successfully',
  };
}
```

### With Computed Fields

```typescript
async findOne(id: number) {
  const book = await this.repo.findOne({ where: { id } });

  if (!book) {
    throw new NotFoundException();
  }

  return {
    ...book,
    fullTitle: `${book.title} by ${book.author}`,
    isNew: book.year >= new Date().getFullYear() - 1,
  };
}
```

---

## 🎯 Checklist מהיר

### Controller

- [ ] Decorator נכון (@Get, @Post, @Put, @Delete)
- [ ] Path ב-@Controller() וב-method
- [ ] @Body()/@Param()/@Query() במקום הנכון
- [ ] DTO עם validation
- [ ] ParseIntPipe ל-IDs
- [ ] @UseGuards() אם צריך auth
- [ ] return this.service.method()

### Service

- [ ] @Injectable()
- [ ] @InjectRepository() ב-constructor
- [ ] async/await לכל DB operation
- [ ] throw NotFoundException אם לא נמצא
- [ ] throw BadRequestException לinput לא תקין
- [ ] throw ConflictException לduplicates
- [ ] try/catch לפעולות שיכולות להיכשל

### DTO

- [ ] export class
- [ ] @IsString(), @IsInt(), וכו'
- [ ] @MinLength(), @MaxLength(), @Min(), @Max()
- [ ] @IsOptional() לשדות אופציונליים
- [ ] @Type(() => Number) לquery parameters

---

זהו! עכשיו יש לך את כל הpatterns הרגילים.
תתרגל אותם ב-[QUICK-EXERCISES.md](QUICK-EXERCISES.md)! 💪
