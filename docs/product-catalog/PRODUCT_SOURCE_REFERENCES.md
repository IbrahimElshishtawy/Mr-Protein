# MR PROTEIN — مراجع ومصادر التحقق من المنتجات (Product Source References)

> **تاريخ البحث والتحقق:** 2026-12-31  
> **المعيار المتبع:** الأولوية للمصادر الرسمية للمصنّع ثم ملصقات العبوات الفعلية، مع الرفض الصريح لخلط المنتجات بأسماء تجارية متشابهة من شركات أخرى.

---

## 1. المصدر الأساسي الأول: الصور الفعلية للعبوات (`VERIFIED_PACKAGING`)

جميع البيانات الأساسية الموثقة (الاسم التجاري، العلامة على العبوة، الحجم الظاهر، المكونات المبرزة على الواجهة، والتحذيرات الظاهرة) مستخلصة مباشرة من الفحص البصري وقراءة النصوص المطبوعة على الصور الأصلية الـ 15 في:
- `/home/ibrahim-elshishtawy/flutter project/Mr-Protein/منتجات الشعر/*.jpeg` (تاريخ الفحص: `2026-12-31`).

---

## 2. نتائج البحث والتحقق عبر الويب (Web Verification — 2026-12-31)

تم إجراء عمليات بحث مستقلة للتحقق من وجود مواقع رسمية أو نشرات مواصفات (SDS / INCI) لعلامتي **Melina Cosmetics** و**Butterfly** (لخطوط `Hairova`, `Sunbliss`, `Ceramide`, `Step One Caviar`, `Lissia`, `Rootiva`, `Scalp Clear`, `Cold Filler`, `Candy Collagen` في السوق المصري):

| الاستعلام المنفذ | النتيجة الفعلية | القرار |
| :--- | :--- | :--- |
| `"Melina Cosmetics" hair protein Hairova OR Sunbliss OR Ceramide OR Rootiva Egypt` | لم يُعثر على موقع رسمي موثق للمصنّع يحتوي على قوائم INCI أو بروتوكولات استخدام لهذا الخط؛ ظهرت علامات أخرى متشابهة بالاسم فقط. | عدم اعتماد أي تركيبة أو INCI من مصادر غير مطابقة (`NOT_AVAILABLE`). |
| `"Melina Cosmetics" "Step One" Caviar OR "Lissia" OR "Scalp Clear" OR "Cold Filler" hair` | لا توجد نشرات مواصفات رسمية مفهرسة لهذه المنتجات بالضبط. | الاعتماد على العبوة الفعلية فقط (`VERIFIED_PACKAGING`). |
| `"Butterfly" "Candy Collagen" hair protein 1000ml Egypt` | لا توجد قاعدة بيانات رسمية موثقة لمنتج `Butterfly Candy Collagen 1000ml`. | الاعتماد على العبوة الفعلية فقط (`VERIFIED_PACKAGING`). |
| `"ميلينا كوزمتكس" OR "صن بليس كولاجين" OR "مجموعة هيروفا" OR "كاندي كولاجين" للشعر` | ظهرت نتائج لمنتجات مختلفة تمامًا (مثل Sunsilk وHerova بالزنجبيل). | تم استبعادها بالكامل لمنع خلط التركيبات. |

---

## 3. جدول استبعاد العلامات المتشابهة (Disambiguation — Rejected Lookalikes)

| الاسم الموجود لدينا | منتج مشابه بالاسم تم استبعاده | سبب الاستبعاد |
| :--- | :--- | :--- |
| `Melina Sunbliss Collagen Extra` | `Sunsilk Collagen Blends` | علامة تجارية وعبوة وتركيبة مختلفة تمامًا. |
| `Melina Hairova Set` | `Herova` (شامبو بالزنجبيل والكافيين) | اسم مشابه فقط؛ عبوة Melina Hairova تحتوي على زيت الأرجان والمورينجا. |
| `Melina Rootiva` | `rootiva.co` | نطاق دولي غير مرتبط بعبوات `Melina Cosmetics` الظاهرة في الصور. |
| `Melina Ceramide` | `Elizavecca CER-100` | منتج كوري مختلف تمامًا في العلامة والشكل والتركيبة. |
| `Butterfly Candy Collagen` | `Candy Therapy` / `Candy Pills` | منتجات أو مكملات أخرى لا تطابق عبوة `Butterfly` السوداء المرفقة. |

---

## 4. المرجع العلمي العام للمكونات المذكورة (`VERIFIED_RELIABLE_SOURCE`)

- الشرح التجميلي العام للمكونات المطبوعة صراحةً على العبوات (مثل: `Collagen`, `Biotin`, `Niacinamide`, `Vitamin C`, `Argan Oil`, `Shea Butter`, `Avocado Oil`, `Rosemary`, `Peppermint Extract`) يقتصر على الدور التجميلي المعروف في مستحضرات العناية بالشعر (الترطيب، التنعيم، اللمعان، إنعاش الفروة) دون استنتاج كامل التركيبة أو تقديم وعود علاجية.
