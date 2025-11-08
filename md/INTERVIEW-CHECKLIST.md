# ✅ Checklist מלא להכנה לראיון Live Coding - NestJS

## 📚 לפני הראיון - הכנה (1-2 שבועות)

### הבנת הפרויקט
- [ ] קרא את כל הקוד בפרויקט books-live
- [ ] הבן את ה-flow המלא: register → login → JWT → protected routes
- [ ] דע להסביר כל module: Books, Auth, Users
- [ ] הבן את כל ה-Guards: JwtAuthGuard, ApiKeyGuard, RateLimitGuard
- [ ] הבן איך TypeORM עובד עם Entities
- [ ] הבן את ה-validation pipeline ו-DTOs
- [ ] זהה נקודות חולשה בקוד (סיסמאות לא מוצפנות וכו')

### חזרה על NestJS Concepts
- [ ] Modules - איך יוצרים ומחברים modules
- [ ] Controllers - routing, decorators (@Get, @Post, @Body, @Param)
- [ ] Services - business logic, dependency injection
- [ ] Providers - @Injectable(), constructor injection
- [ ] Guards - CanActivate, execution context
- [ ] Interceptors - request/response transformation
- [ ] Pipes - validation, transformation
- [ ] Middleware - request processing
- [ ] Exception Filters - error handling

### חזרה על TypeORM
- [ ] Entities - @Entity, @Column, @PrimaryGeneratedColumn
- [ ] Relations - @OneToMany, @ManyToOne, @ManyToMany
- [ ] Repository pattern - save, find, findOne, remove
- [ ] QueryBuilder - where, orWhere, join, orderBy
- [ ] Transactions - queryRunner, transaction decorator
- [ ] Migrations - generating and running

### חזרה על Authentication & Security
- [ ] JWT - payload, signing, verification, expiration
- [ ] Passport strategies - local, jwt
- [ ] bcrypt - hashing, comparing, salt rounds
- [ ] Guards vs Middleware - מתי להשתמש במה
- [ ] CORS, CSRF, XSS, SQL Injection - basic awareness

### תכנות TypeScript
- [ ] Interfaces vs Types
- [ ] Generics - T, extends, constraints
- [ ] Decorators - class, method, parameter, property
- [ ] Async/Await - promises, error handling
- [ ] Error handling - try/catch, custom exceptions
- [ ] Array methods - map, filter, reduce, find, some, every

### Testing
- [ ] Jest basics - describe, it, expect
- [ ] Mocking - jest.fn(), jest.spyOn()
- [ ] NestJS testing - Test.createTestingModule()
- [ ] E2E testing - supertest, INestApplication
- [ ] Coverage - what is good coverage?

---

## 🔧 הכנת סביבת עבודה (יום לפני)

### Software Setup
- [ ] Node.js מותקן (v18+) - בדוק: `node --version`
- [ ] npm מותקן - בדוק: `npm --version`
- [ ] VS Code עם extensions:
  - [ ] ESLint
  - [ ] Prettier
  - [ ] TypeScript
  - [ ] REST Client / Thunder Client
- [ ] Postman או Insomnia מותקן
- [ ] Git מוגדר - בדוק: `git --version`

### Project Setup
- [ ] `cd books-live`
- [ ] `npm install` - ודא שהכל מותקן בלי errors
- [ ] `npm run start:dev` - ודא שהשרת עולה
- [ ] בדוק endpoints עם curl/Postman:
  - [ ] GET http://localhost:3000 → "Hello World!"
  - [ ] POST http://localhost:3000/auth/register
  - [ ] POST http://localhost:3000/auth/login
  - [ ] GET http://localhost:3000/books
- [ ] `npm run test` - ודא שהטסטים רצים
- [ ] בדוק ש-books.db נוצר

### Tools & Resources
- [ ] פתח את [NestJS Docs](https://docs.nestjs.com) בטאב
- [ ] פתח את [TypeORM Docs](https://typeorm.io) בטאב
- [ ] הכן terminal נקי
- [ ] הכן Postman collection עם requests בסיסיים
- [ ] סגור אפליקציות מיותרות (Slack, email, etc.)

### Environment Variables
- [ ] צור `.env` file אם לא קיים:
```bash
JWT_SECRET=your-super-secret-jwt-key-change-in-production
PORT=3000
API_KEY=secret-key-123
```
- [ ] ודא ש-.env עובד: `echo $JWT_SECRET` (Linux/Mac) או `echo %JWT_SECRET%` (Windows)

---

## 🎤 במהלך הראיון - Execution

### שלב 1: הבנת הדרישה (5 דקות)
- [ ] **קרא בעיון** את השאלה פעמיים
- [ ] **זהה** מה מבקשים:
  - [ ] Endpoint חדש?
  - [ ] Feature חדש?
  - [ ] תיקון/שיפור?
  - [ ] Testing?
- [ ] **שאל שאלות הבהרה**:
  - "האם צריך authentication?"
  - "איך לטפל ב-edge cases?"
  - "יש requirements ספציפיים לvalidation?"
  - "צריך error handling מיוחד?"
- [ ] **תכנן** את הפתרון לפני שכותבים קוד

### שלב 2: תכנון (3-5 דקות)
- [ ] **רשום** (בקול או על נייר) את הצעדים:
  ```
  1. צור DTO חדש
  2. עדכן Entity
  3. עדכן Service
  4. עדכן Controller
  5. הוסף Guard אם צריך
  6. בדוק
  ```
- [ ] **זהה** אילו קבצים צריך לערוך/ליצור
- [ ] **דע** איזה dependencies להתקין

### שלב 3: כתיבת קוד (20-30 דקות)
- [ ] **התחל פשוט** - עבוד קודם כל, אח"כ שפר
- [ ] **דבר תוך כדי**:
  - "אני יוצר DTO חדש עם validation..."
  - "עכשיו אני מוסיף method לservice..."
  - "אני מוסיף error handling פה כי..."
- [ ] **כתוב קוד נקי**:
  - [ ] שמות משתנים ברורים
  - [ ] פונקציות קצרות וממוקדות
  - [ ] Type annotations ברורים
  - [ ] קוד מפורמט (Prettier)
- [ ] **הוסף validation תמיד**:
  - [ ] DTOs עם class-validator decorators
  - [ ] ParseIntPipe ל-params
  - [ ] Type checking
- [ ] **טפל ב-errors**:
  - [ ] try/catch בפעולות async
  - [ ] throw NestJS exceptions (NotFoundException, BadRequestException)
  - [ ] error messages ברורים
- [ ] **בדוק את עצמך**:
  - "האם הקוד הזה יכול לזרוק error?"
  - "מה קורה אם הקלט null/undefined?"
  - "האם validation מספיק?"

### שלב 4: בדיקה (5-10 דקות)
- [ ] **הרץ את השרת** - `npm run start:dev`
- [ ] **בדוק syntax errors** - אין errors בterminal?
- [ ] **בדוק עם curl/Postman**:
  - [ ] Happy path - הכל עובד?
  - [ ] Invalid input - מקבל 400 Bad Request?
  - [ ] Not found - מקבל 404?
  - [ ] Unauthorized - מקבל 401?
- [ ] **הרץ tests** אם יש - `npm run test`

### שלב 5: Refactoring (אם יש זמן)
- [ ] **שפר קוד**:
  - [ ] הוצא קוד חוזר לפונקציות
  - [ ] הוסף comments אם צריך
  - [ ] שפר error messages
- [ ] **הוסף features**:
  - [ ] Logging
  - [ ] Caching
  - [ ] Additional validation
- [ ] **שאל**: "מה עוד תרצו שאשפר?"

---

## 💬 תקשורת במהלך הראיון

### DO - תעשה
- ✅ **דבר בקול רם** - הסבר מה אתה עושה
- ✅ **שאל שאלות** - אל תניח הנחות
- ✅ **הודה בטעויות** - "אופס, טעיתי פה, אני מתקן"
- ✅ **קח רגע לחשוב** - "רגע, תן לי לחשוב..."
- ✅ **הסבר החלטות** - "אני בוחר ב-X כי..."
- ✅ **חפש בdocs** - זה לגיטימי!
- ✅ **הראה process** - debugging, thinking, planning

### DON'T - אל תעשה
- ❌ **שקט מוחלט** - לא יודעים מה אתה חושב
- ❌ **חרדה מטעויות** - זה חלק מהתהליך
- ❌ **לחפש "הפתרון המושלם"** - עבוד > מושלם
- ❌ **לדלג על validation** - תמיד validate input!
- ❌ **להתעלם מerrors** - צריך error handling
- ❌ **לכתוב console.log** - השתמש בlogger נכון
- ❌ **להישבר מלחץ** - קח נשימה עמוקה

---

## 🎯 נושאים חשובים לדעת

### NestJS Decorators שכיחים
```typescript
// Class decorators
@Controller('path')
@Injectable()
@Module({...})

// Route decorators
@Get(), @Post(), @Put(), @Delete(), @Patch()
@HttpCode(204)
@Header('key', 'value')
@Redirect('url')

// Parameter decorators
@Body(), @Param(), @Query(), @Headers()
@Req(), @Res()
@CurrentUser() // custom

// Guard decorators
@UseGuards(JwtAuthGuard)
@UseInterceptors(LoggingInterceptor)
@UsePipes(ValidationPipe)

// Swagger decorators
@ApiTags('books')
@ApiOperation({ summary: '...' })
@ApiResponse({ status: 200, ... })
```

### TypeORM Patterns
```typescript
// Find operations
repository.find()
repository.findOne({ where: { id } })
repository.findOneBy({ username })
repository.findAndCount()

// Save operations
repository.save(entity)
repository.insert(entity)
repository.update(id, changes)
repository.remove(entity)
repository.delete(id)

// QueryBuilder
repository.createQueryBuilder('alias')
  .where('alias.field = :value', { value })
  .andWhere('alias.other > :min', { min })
  .orWhere('alias.name LIKE :search', { search: '%term%' })
  .leftJoinAndSelect('alias.relation', 'rel')
  .orderBy('alias.createdAt', 'DESC')
  .skip(offset)
  .take(limit)
  .getMany()
```

### Common NestJS Exceptions
```typescript
throw new BadRequestException('Invalid input')
throw new UnauthorizedException('Not authenticated')
throw new ForbiddenException('No permission')
throw new NotFoundException('Resource not found')
throw new ConflictException('Already exists')
throw new InternalServerErrorException('Server error')
```

### Validation Decorators
```typescript
@IsString()
@IsInt(), @IsNumber()
@IsBoolean()
@IsEmail()
@IsUrl()
@IsUUID()
@IsDate()
@IsEnum(MyEnum)
@IsOptional()
@IsNotEmpty()
@MinLength(3), @MaxLength(100)
@Min(0), @Max(100)
@IsPositive(), @IsNegative()
@Matches(/regex/)
@ValidateNested()
@Type(() => ClassName)
```

---

## 📊 ציפיות לפי רמה

### Junior Developer
**מה צפויים:**
- [ ] יודע ליצור basic CRUD
- [ ] מבין DTOs ו-validation
- [ ] יודע להשתמש ב-TypeORM repository
- [ ] מבין decorators בסיסיים
- [ ] יכול להוסיף endpoint פשוט
- [ ] מטפל ב-errors בסיסיים

**טיפים:**
- התמקד בבסיס - CRUD טוב עדיף על feature מתקדם שבור
- שאל הרבה שאלות
- דבר על מה שאתה עושה
- הראה שאתה לומד במהירות

### Mid-Level Developer
**מה צפויים:**
- [ ] כל מה ש-Junior + ...
- [ ] מבין authentication/authorization
- [ ] יודע ליישם Guards מותאמים
- [ ] מכיר patterns: Repository, DI
- [ ] יכול לכתוב tests בסיסיים
- [ ] מטפל ב-edge cases
- [ ] מבין caching, rate limiting

**טיפים:**
- הראה design thinking - למה בחרת בפתרון הזה?
- דבר על trade-offs
- תן דגש לsecurity
- הסבר על scalability

### Senior Developer
**מה צפויים:**
- [ ] כל מה ש-Mid + ...
- [ ] אדריכלות - איך לארגן modules
- [ ] Testing מקיף - unit + E2E
- [ ] Performance - caching, optimization
- [ ] Security - OWASP, best practices
- [ ] Production ready - Docker, monitoring, logging
- [ ] Code review skills
- [ ] Mentoring - יכול להסביר לאחרים

**טיפים:**
- הראה איך אתה חושב על המערכת כמכלול
- דבר על monitoring, observability
- הזכר best practices
- הצע שיפורים מעבר לדרישה
- הראה leadership - "אני הייתי עושה כך... אבל זה תלוי ב..."

---

## 🐛 Debug Checklist - אם משהו לא עובד

### Server לא עולה
- [ ] בדוק `npm install` רץ בלי errors
- [ ] בדוק syntax errors בterminal
- [ ] בדוק שה-port פנוי (3000)
- [ ] בדוק .env variables
- [ ] בדוק database connection

### Endpoint מחזיר 404
- [ ] בדוק route ב-Controller - נכון?
- [ ] בדוק שה-Controller ב-Module.controllers
- [ ] בדוק שה-Module ב-AppModule.imports
- [ ] בדוק את ה-URL שאתה קורא לו

### Endpoint מחזיר 400 (Bad Request)
- [ ] בדוק validation ב-DTO
- [ ] בדוק שהשדות match את השמות
- [ ] בדוק types - string vs number
- [ ] בדוק ValidationPipe enabled
- [ ] בדוק את ה-payload ש שולח

### Endpoint מחזיר 401 (Unauthorized)
- [ ] בדוק JWT token ב-header: `Authorization: Bearer <token>`
- [ ] בדוק שה-token valid (לא expired)
- [ ] בדוק JwtStrategy configured נכון
- [ ] בדוק JWT_SECRET ב-.env

### Endpoint מחזיר 500 (Internal Server Error)
- [ ] בדוק logs בterminal
- [ ] בדוק stack trace
- [ ] בדוק database connection
- [ ] הוסף try/catch ו-log את ה-error
- [ ] בדוק null/undefined values

### TypeORM Errors
- [ ] בדוק Entity decorators נכונים
- [ ] בדוק relations מוגדרים נכון
- [ ] בדוק שהטבלה קיימת (synchronize: true)
- [ ] בדוק את ה-query - log אותו
- [ ] בדוק foreign keys

---

## 📝 Template Responses לשאלות נפוצות

### "ספר לי על הפרויקט books-live"
> "בניתי REST API לניהול ספרים עם NestJS. המערכת כוללת 3 modules עיקריים:
> - Books Module - CRUD מלא לספרים עם חיפוש ופגינציה
> - Auth Module - JWT authentication עם register/login
> - Users Module - ניהול משתמשים
>
> השתמשתי ב-TypeORM עם SQLite, הוספתי Guards לאבטחה (JWT, API Key, Rate Limiting),
> ו-validation מלא עם class-validator. יש גם error handling עם NestJS exceptions."

### "מה ההבדל בין Guard ל-Interceptor?"
> "Guard קובע אם request יכול להמשיך או לא (authorization/authentication).
> הוא רץ לפני הroute handler ומחזיר true/false.
>
> Interceptor יכול לשנות את הrequest/response, להוסיף logging, caching, וכו'.
> הוא רץ לפני ואחרי הroute handler ויכול לשנות את התוצאה."

### "איך עובד JWT authentication?"
> "1. User מתחבר עם username/password
> 2. Server מאמת credentials ומייצר JWT token עם payload (userId, username)
> 3. Server חותם את הtoken עם secret ושולח לclient
> 4. Client שומר token (localStorage/cookie)
> 5. כל request הבא - client שולח: Authorization: Bearer <token>
> 6. JwtStrategy מאמת חתימה + expiration ומחזיר user מהpayload
> 7. User נוסף ל-request.user"

### "מה זה Dependency Injection?"
> "זה pattern שבו class לא יוצרת את הdependencies שלה, אלא מקבלת אותן מבחוץ.
> ב-NestJS, אתה מסמן class ב-@Injectable() ו-NestJS יוצר instance אחד (singleton)
> ומזריק אותו לכל מי שצריך דרך constructor.
>
> יתרונות: testability (קל ל-mock), loose coupling, reusability."

### "איך תבדוק את הקוד שכתבת?"
> "1. Unit tests - mock את הrepository, test כל method בservice
> 2. Integration tests - test עם real database (test DB)
> 3. E2E tests - test את כל הflow מend to end עם supertest
> 4. Manual testing - Postman/curl עם happy path + edge cases
> 5. בדיקת logs - שכל error מתועד"

---

## 🚀 ביום הראיון

### בוקר הראיון
- [ ] **שינה טובה** - לפחות 7 שעות
- [ ] **ארוחת בוקר** - אל תבוא רעב
- [ ] **קפה** - אם זה עוזר לך (אבל לא יותר מדי!)

### 30 דקות לפני
- [ ] **סגור הסחות** - Slack, email, phone
- [ ] **הכן סביבה** - terminal, VS Code, docs
- [ ] **נשימה** - 5 נשימות עמוקות
- [ ] **חזרה מהירה** - עבור על הproject בראש
- [ ] **חיבור אינטרנט** - בדוק שזה יציב
- [ ] **מצלמה/מיקרופון** - בדוק שזה עובד

### במהלך
- ☕ **שתה מים** - תשאיר בקבוק בקרבת מקום
- 🧘 **נשימה** - אם נלחץ, קח רגע
- 💬 **דבר** - הסבר מה אתה עושה
- ❓ **שאל** - אל תניח הנחות
- 😊 **חייך** - גם אם וירטואלי!

### אחרי
- 🎉 **תחגוג** - סיימת!
- 📝 **כתוב הערות** - מה היה טוב/רע
- 📧 **תודה** - שלח thank you email
- 🧘 **תירגע** - עשית מה שיכולת

---

## 💪 Mindset הנכון

### זכור:
- ✅ **אף אחד לא מושלם** - גם seniors טועים
- ✅ **Process חשוב** - איך אתה חושב, לא רק התוצאה
- ✅ **שאלות זה טוב** - מראה שאתה חושב
- ✅ **טעויות זה OK** - איך מתקנים זה מה שחשוב
- ✅ **אתה יודע הרבה** - אל תמעיט בערכך!

### תזכורות:
- 🎯 **Focus על הדרישה** - אל תסתבך בfeatures מיותרים
- 🛠️ **עבוד > מושלם** - קוד שרץ עדיף על קוד "מושלם" שלא עובד
- 🧩 **צעד אחר צעד** - פרק לחלקים קטנים
- 🔄 **Iterate** - עשה פשוט, אח"כ שפר
- 💬 **Communicate** - דבר על מה שאתה עושה

---

## 📖 Resources מומלצים

### תיעוד
- [NestJS Documentation](https://docs.nestjs.com)
- [TypeORM Documentation](https://typeorm.io)
- [class-validator Decorators](https://github.com/typestack/class-validator#validation-decorators)
- [Passport.js JWT Strategy](http://www.passportjs.org/packages/passport-jwt/)

### Cheat Sheets
- [NestJS Cheat Sheet](https://gist.github.com/jmcdo29/6c35e2a2ca11dc1ccf1f60dafeb8025d)
- [TypeORM Cheat Sheet](https://typeorm.io/)
- [TypeScript Cheat Sheet](https://www.typescriptlang.org/cheatsheets)

### Practice
- [NestJS Examples](https://github.com/nestjs/nest/tree/master/sample)
- [TypeORM Examples](https://github.com/typeorm/typeorm/tree/master/sample)

---

## 🎬 Final Checklist

### היום לפני הראיון
- [ ] קראתי את כל החומר להכנה
- [ ] הרצתי את הפרויקט בהצלחה
- [ ] בדקתי את כל ה-endpoints
- [ ] חזרתי על NestJS concepts
- [ ] הכנתי את סביבת העבודה
- [ ] ישנתי טוב

### 1 שעה לפני
- [ ] הרצתי `npm run start:dev` - עובד
- [ ] פתחתי VS Code + Terminal + Postman
- [ ] פתחתי docs טאבים
- [ ] סגרתי הסחות
- [ ] נשמתי עמוק

### במהלך
- [ ] הבנתי את הדרישה
- [ ] תכננתי את הפתרון
- [ ] דיברתי תוך כדי
- [ ] כתבתי קוד נקי
- [ ] הוספתי validation
- [ ] טיפלתי ב-errors
- [ ] בדקתי את הקוד

### אחרי
- [ ] שלחתי thank you email
- [ ] תיעדתי מה למדתי
- [ ] חגגתי! 🎉

---

## 🌟 אתה מוכן!

יש לך:
- ✅ פרויקט מוצק לעבוד איתו
- ✅ 15 שאלות תרגול מגוונות
- ✅ הבנה עמוקה של NestJS
- ✅ Checklist מלא
- ✅ Mindset נכון

**זכור**: הראיון זה לא רק בדיקה של מה שאתה יודע, אלא גם איך אתה חושב, פותר בעיות, ועובד עם אחרים.

תהיה אותנטי, תשאל שאלות, ותהנה מהתהליך!

בהצלחה! 🚀💪

---

## 📞 אם נתקעת בראיון

### אם לא יודע תשובה
"אני לא בטוח בתשובה המדויקת, אבל אני חושב ש... [ניחוש מושכל]. איך הייתם עושים את זה?"

### אם טועה
"רגע, אני רואה שטעיתי פה. הבעיה היא ש... [הסבר]. אני מתקן עכשיו."

### אם צריך רגע
"תנו לי רגע לחשוב על זה..." [5-10 שניות חשיבה זה OK!]

### אם צריך לחפש
"אני זוכר שיש decorator בשביל זה אבל לא בדיוק את השם. אפשר להסתכל בdocs?"

### אם לא מבין דרישה
"רק רוצה לוודא שהבנתי נכון - אתם רוצים ש... [חזור על הדרישה במילים שלך]?"

זה מראה בגרות, לא חולשה! 💪
