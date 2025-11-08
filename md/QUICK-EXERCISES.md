# ⚡ 10 תרגילים מהירים - 15-20 דקות כל אחד

כל תרגיל מתמקד בpattern אחד שחוזר בראיונות.
**זמן את עצמך!** 15-20 דקות מקסימום לכל תרגיל.

---

## 🟢 תרגיל #1: Query Parameters בסיסי (15 דק')

### המשימה

הוסף endpoint ל-BooksController שמחפש ספרים לפי שנה וקטגוריה.

### דרישות

- `GET /books/filter?year=2024&category=tech&sortBy=title`
- year - אופציונלי, integer
- category - אופציונלי, string
- sortBy - אופציונלי, 'title' או 'author' (default: 'title')
- החזר רק ספרים שעונים על הקריטריונים

### מה לכתוב

1. צור `FilterBooksQueryDto` עם validation
2. הוסף method ל-BooksService
3. הוסף endpoint ל-BooksController

### קובץ: src/books/dto/filter-books.query.dto.ts

```typescript
import { IsOptional, IsString, IsInt, IsEnum } from 'class-validator';
import { Type } from 'class-transformer';

export class FilterBooksQueryDto {
  // TODO: השלם את הDTO
}
```

### קובץ: src/books/books.service.ts

```typescript
// הוסף method:
async filterBooks(filters: FilterBooksQueryDto) {
  // TODO: השלם
}
```

### קובץ: src/books/books.controller.ts

```typescript
// הוסף endpoint:
@Get('filter')
filter(@Query() filters: FilterBooksQueryDto) {
  // TODO: השלם
}
```

### בדיקה

```bash
curl "http://localhost:3000/books/filter?year=2024&category=tech"
curl "http://localhost:3000/books/filter?sortBy=author"
```

<details>
<summary>💡 רמז</summary>

- השתמש ב-QueryBuilder
- `@IsEnum(['title', 'author'])` לsortBy
- `@Type(() => Number)` ל-year
- `qb.andWhere()` לכל filter

</details>

---

## 🟢 תרגיל #2: Path + Body ביחד (15 דק')

### המשימה

צור endpoint שמעדכן רק את ה-price של ספר.

### דרישות

- `PATCH /books/:id/price`
- קבל את המחיר החדש ב-body
- בדוק שהמחיר > 0
- החזר את הספר המעודכן

### מה לכתוב

1. צור `UpdatePriceDto`
2. הוסף method ל-BooksService
3. הוסף endpoint ל-BooksController

### התחל כאן

```typescript
// src/books/dto/update-price.dto.ts
export class UpdatePriceDto {
  // TODO
}

// src/books/books.service.ts
async updatePrice(id: number, price: number) {
  // TODO
}

// src/books/books.controller.ts
@Patch(':id/price')
updatePrice(/* TODO */) {
  // TODO
}
```

### בדיקה

```bash
curl -X PATCH http://localhost:3000/books/1/price \
  -H "Content-Type: application/json" \
  -d '{"price": 99}'

# שגיאה
curl -X PATCH http://localhost:3000/books/1/price \
  -H "Content-Type: application/json" \
  -d '{"price": -10}'
```

---

## 🟡 תרגיל #3: Relations - קבלת ספרים לפי מחבר (20 דק')

### המשימה

נניח שיש לנו טבלת Authors. הוסף endpoint שמחזיר את כל הספרים של מחבר מסוים.

### הכנה

קודם צור Entity:

```typescript
// src/authors/author.entity.ts
@Entity()
export class AuthorEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column()
  email: string;

  @OneToMany(() => BookEntity, (book) => book.author)
  books: BookEntity[];
}

// עדכן את BookEntity
@Entity()
export class BookEntity {
  // ... existing fields

  @ManyToOne(() => AuthorEntity, (author) => author.books)
  author: AuthorEntity;

  @Column()
  authorId: number;
}
```

### דרישות

- `GET /authors/:authorId/books`
- החזר את כל הספרים של המחבר
- אם המחבר לא קיים - 404
- תמיכה בpagination: `?offset=0&limit=10`

### מה לכתוב

1. צור AuthorsModule, Service, Controller
2. הוסף method שמחזיר ספרים של מחבר
3. הוסף endpoint

### בדיקה

```bash
curl http://localhost:3000/authors/1/books
curl "http://localhost:3000/authors/1/books?offset=0&limit=5"
curl http://localhost:3000/authors/999/books  # 404
```

<details>
<summary>💡 רמז</summary>

```typescript
const author = await this.authorRepo.findOne({
  where: { id: authorId },
  relations: ['books'],
});
```

</details>

---

## 🟡 תרגיל #4: Business Logic - השאלת ספר (20 דק')

### המשימה

צור מערכת השאלת ספרים:

- ספר יכול להיות borrowed או available
- רק ספר available ניתן להשאיל
- צריך לדעת מי שאל (userId)

### דרישות

- `POST /books/:id/borrow` - השאל ספר
- `POST /books/:id/return` - החזר ספר
- בדוק שהספר available לפני השאלה
- שמור מי שאל ומתי

### הכנה

עדכן Entity:

```typescript
@Entity()
export class BookEntity {
  // ... existing fields

  @Column({ default: true })
  isAvailable: boolean;

  @Column({ nullable: true })
  borrowedBy?: number;

  @Column({ nullable: true })
  borrowedAt?: Date;
}
```

### מה לכתוב

```typescript
// DTO
export class BorrowBookDto {
  @IsInt()
  userId: number;
}

// Service
async borrowBook(bookId: number, userId: number) {
  // TODO:
  // 1. מצא ספר
  // 2. בדוק שavailable
  // 3. עדכן isAvailable = false
  // 4. שמור borrowedBy + borrowedAt
}

async returnBook(bookId: number) {
  // TODO:
  // 1. מצא ספר
  // 2. בדוק שהוא מושאל
  // 3. עדכן isAvailable = true
  // 4. אפס borrowedBy + borrowedAt
}

// Controller
@Post(':id/borrow')
borrow(/* TODO */) {}

@Post(':id/return')
return(/* TODO */) {}
```

### בדיקה

```bash
# השאל
curl -X POST http://localhost:3000/books/1/borrow \
  -H "Content-Type: application/json" \
  -d '{"userId": 5}'

# נסה שוב - צריך error
curl -X POST http://localhost:3000/books/1/borrow \
  -H "Content-Type: application/json" \
  -d '{"userId": 6}'

# החזר
curl -X POST http://localhost:3000/books/1/return
```

---

## 🟡 תרגיל #5: Aggregations - סטטיסטיקות (20 דק')

### המשימה

צור endpoint שמחזיר סטטיסטיקות על הספרים.

### דרישות

- `GET /books/stats`
- `GET /books/stats?year=2024` - סטטיסטיקות לשנה מסוימת
- החזר:
  - סה"כ ספרים
  - ספרים available
  - ספרים מושאלים
  - רשימת שנים ייחודיות

### מה לכתוב

```typescript
// Service
async getStats(year?: number) {
  let query = this.bookRepository.createQueryBuilder('book');

  if (year) {
    query = query.where('book.year = :year', { year });
  }

  const allBooks = await query.getMany();

  return {
    total: allBooks.length,
    available: allBooks.filter(b => b.isAvailable).length,
    borrowed: allBooks.filter(b => !b.isAvailable).length,
    uniqueYears: [...new Set(allBooks.map(b => b.year))].sort(),
  };
}

// Controller
@Get('stats')
getStats(@Query('year', /* TODO: pipe אופציונלי */) year?: number) {
  return this.service.getStats(year);
}
```

### בדיקה

```bash
curl http://localhost:3000/books/stats
curl http://localhost:3000/books/stats?year=2024
```

---

## 🟡 תרגיל #6: Bulk Operations (20 דק')

### המשימה

הוסף אפשרות ליצור מספר ספרים בבת אחת ולמחוק מספר ספרים.

### דרישות

- `POST /books/bulk` - צור מספר ספרים
- `DELETE /books/bulk` - מחק לפי רשימת IDs
- Validate כל ספר
- החזר כמה ספרים נוצרו/נמחקו

### מה לכתוב

```typescript
// DTOs
export class BulkCreateBooksDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateBookDto)
  books: CreateBookDto[];
}

export class BulkDeleteBooksDto {
  @IsArray()
  @IsInt({ each: true })
  ids: number[];
}

// Service
async createMany(dtos: CreateBookDto[]) {
  // TODO: צור את כל הספרים
  // החזר { created: number, books: BookEntity[] }
}

async deleteMany(ids: number[]) {
  // TODO: מחק לפי IDs
  // החזר { deleted: number }
}

// Controller
@Post('bulk')
createMany(@Body() dto: BulkCreateBooksDto) {
  // TODO
}

@Delete('bulk')
deleteMany(@Body() dto: BulkDeleteBooksDto) {
  // TODO
}
```

### בדיקה

```bash
# צור bulk
curl -X POST http://localhost:3000/books/bulk \
  -H "Content-Type: application/json" \
  -d '{
    "books": [
      {"title": "Book 1", "author": "Author 1", "year": 2024},
      {"title": "Book 2", "author": "Author 2", "year": 2023}
    ]
  }'

# מחק bulk
curl -X DELETE http://localhost:3000/books/bulk \
  -H "Content-Type: application/json" \
  -d '{"ids": [1, 2, 3]}'
```

---

## 🔴 תרגיל #7: Status Flow - סטטוס הזמנה (25 דק')

### המשימה

צור מערכת הזמנת ספרים עם flow של statuses.

### הכנה

```typescript
// Enum
export enum OrderStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  SHIPPED = 'shipped',
  DELIVERED = 'delivered',
  CANCELLED = 'cancelled',
}

// Entity
@Entity()
export class OrderEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  bookId: number;

  @Column()
  userId: number;

  @Column({
    type: 'simple-enum',
    enum: OrderStatus,
    default: OrderStatus.PENDING,
  })
  status: OrderStatus;

  @CreateDateColumn()
  createdAt: Date;
}
```

### דרישות

- `POST /orders` - צור הזמנה (status: PENDING)
- `PATCH /orders/:id/status` - עדכן status
- Validate transitions:
  - PENDING → APPROVED או CANCELLED
  - APPROVED → SHIPPED או CANCELLED
  - SHIPPED → DELIVERED
  - DELIVERED/CANCELLED → אי אפשר לשנות!

### מה לכתוב

```typescript
// DTO
export class UpdateOrderStatusDto {
  @IsEnum(OrderStatus)
  status: OrderStatus;
}

// Service
async updateStatus(id: number, newStatus: OrderStatus) {
  const order = await this.findOne(id);

  // Define valid transitions
  const validTransitions = {
    [OrderStatus.PENDING]: [OrderStatus.APPROVED, OrderStatus.CANCELLED],
    [OrderStatus.APPROVED]: [OrderStatus.SHIPPED, OrderStatus.CANCELLED],
    [OrderStatus.SHIPPED]: [OrderStatus.DELIVERED],
    [OrderStatus.DELIVERED]: [],
    [OrderStatus.CANCELLED]: [],
  };

  // TODO: בדוק שהtransition חוקי
  // TODO: עדכן status
}
```

### בדיקה

```bash
# צור הזמנה
curl -X POST http://localhost:3000/orders \
  -H "Content-Type: application/json" \
  -d '{"bookId": 1, "userId": 5}'

# עדכן לapproved - OK
curl -X PATCH http://localhost:3000/orders/1/status \
  -H "Content-Type: application/json" \
  -d '{"status": "approved"}'

# נסה לעדכן לdelivered ישירות - ERROR
curl -X PATCH http://localhost:3000/orders/1/status \
  -H "Content-Type: application/json" \
  -d '{"status": "delivered"}'
```

---

## 🔴 תרגיל #8: Nested Resources (25 דק')

### המשימה

צור מערכת reviews לספרים:

- `GET /books/:bookId/reviews` - כל הreviews
- `POST /books/:bookId/reviews` - הוסף review
- `GET /books/:bookId/reviews/:reviewId` - review ספציפי
- `DELETE /books/:bookId/reviews/:reviewId` - מחק review

### הכנה

```typescript
@Entity()
export class ReviewEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  bookId: number;

  @Column()
  userId: number;

  @Column()
  rating: number; // 1-5

  @Column()
  comment: string;

  @CreateDateColumn()
  createdAt: Date;
}
```

### דרישות

- rating בין 1-5
- comment לפחות 10 תווים
- בדוק שהbook קיים לפני יצירת review
- בדוק שהreview שייך לbook הנכון

### מה לכתוב

```typescript
// DTO
export class CreateReviewDto {
  @IsInt()
  @Min(1)
  @Max(5)
  rating: number;

  @IsString()
  @MinLength(10)
  comment: string;

  @IsInt()
  userId: number;
}

// Service + Controller
// TODO: 4 endpoints
```

---

## 🔴 תרגיל #9: Advanced Filtering (25 דק')

### המשימה

צור endpoint מתקדם לחיפוש ספרים עם כל האפשרויות:

### דרישות

- `GET /books/advanced-search`
- search - חיפוש בtitle/author
- yearFrom, yearTo - טווח שנים
- minPrice, maxPrice - טווח מחירים (אם הוספת price)
- isAvailable - רק available או רק מושאלים
- sortBy - title, author, year (default: createdAt)
- sortOrder - ASC, DESC (default: DESC)
- offset, limit - pagination

### מה לכתוב

```typescript
// DTO
export class AdvancedSearchDto {
  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsInt()
  @Type(() => Number)
  yearFrom?: number;

  @IsOptional()
  @IsInt()
  @Type(() => Number)
  yearTo?: number;

  // TODO: שאר השדות

  @IsOptional()
  @IsEnum(['title', 'author', 'year', 'createdAt'])
  sortBy?: string = 'createdAt';

  @IsOptional()
  @IsEnum(['ASC', 'DESC'])
  sortOrder?: 'ASC' | 'DESC' = 'DESC';
}

// Service
async advancedSearch(filters: AdvancedSearchDto) {
  const qb = this.bookRepository.createQueryBuilder('book');

  // TODO: הוסף כל הfilters

  // Pagination
  const [data, total] = await qb
    .skip(filters.offset)
    .take(filters.limit)
    .getManyAndCount();

  return {
    data,
    meta: { total, offset: filters.offset, limit: filters.limit },
  };
}
```

### בדיקה

```bash
curl "http://localhost:3000/books/advanced-search?search=typescript&yearFrom=2020&yearTo=2024&isAvailable=true&sortBy=year&sortOrder=DESC&offset=0&limit=10"
```

---

## 🔴 תרגיל #10: ראיון מלא - מערכת Categories (30 דק')

### המשימה

צור feature מלא: Categories לספרים.

### דרישות מלאות

1. **Entity**: CategoryEntity עם id, name, description
2. **DTOs**: Create, Update, Query
3. **CRUD מלא**:
   - POST /categories
   - GET /categories (עם search + pagination)
   - GET /categories/:id
   - PUT /categories/:id
   - DELETE /categories/:id
4. **Relations**:
   - GET /categories/:id/books - כל הספרים בcategory
   - PATCH /books/:id/category - עדכן category של ספר
5. **Business Logic**:
   - לא ניתן למחוק category עם ספרים
   - validation: name ייחודי

### מה לכתוב

1. Category Entity
2. 3 DTOs
3. CategoriesService עם כל הmethods
4. CategoriesController עם כל הendpoints
5. עדכן BooksService לעבוד עם categories

### זמן: 30 דקות

**זה סימולציה של ראיון אמיתי!**

### התחל

```bash
# צור files
nest g module categories
nest g service categories
nest g controller categories
```

### בדיקה מלאה

```bash
# צור category
curl -X POST http://localhost:3000/categories \
  -H "Content-Type: application/json" \
  -d '{"name": "Technology", "description": "Tech books"}'

# קבל categories
curl http://localhost:3000/categories

# קבל ספרים בcategory
curl http://localhost:3000/categories/1/books

# עדכן category של ספר
curl -X PATCH http://localhost:3000/books/1/category \
  -H "Content-Type: application/json" \
  -d '{"categoryId": 1}'

# נסה למחוק category עם ספרים - ERROR
curl -X DELETE http://localhost:3000/categories/1
```

---

## 🎯 איך להשתמש בתרגילים

### שיטת הלמידה

1. **קרא את התרגיל** - הבן מה מבקשים
2. **תכנן 2 דקות** - מה צריך לכתוב?
3. **כתוב קוד** - 15 דקות ללא הסחות
4. **בדוק** - הרץ curl commands
5. **refactor** - אם נשאר זמן

### עצות

- ⏱️ **זמן את עצמך** - השתמש בטיימר!
- 🗣️ **דבר בקול רם** - כאילו יש מראיין
- ❌ **אל תעתיק** - נסה בעצמך קודם
- 📝 **כתוב הערות** - מה למדת?
- 🔄 **חזור על תרגילים** - בפעם השנייה תהיה מהיר יותר

### סדר מומלץ ל-5 שעות

**שעה 1**: תרגילים #1, #2
**שעה 2**: תרגילים #3, #4
**שעה 3**: תרגילים #5, #6
**שעה 4**: תרגילים #7, #8
**שעה 5**: תרגילים #9, #10 (סימולציות)

---

## 💪 זהו - עכשיו תתחיל!

בחר תרגיל, הפעל טיימר, ותכתוב קוד!
בהצלחה! 🚀
