/**
 * OmniConverter 2.0 — OmniSearch Client Controller
 * Instant client-side search across all 15 domains, Batch 1 & 2 calculators,
 * and measurement converters. Supports keyboard navigation and Ctrl+K / Cmd+K.
 */

(function() {
  const searchIndex = [
  {
    "name": "Age Calculator",
    "path": "/age-calculator",
    "category": "Math & Tools",
    "lang": "en",
    "tags": "age calculator age calculator math tools en"
  },
  {
    "name": "Amortization Calculator",
    "path": "/amortization-calculator",
    "category": "Finance",
    "lang": "en",
    "tags": "amortization calculator amortization calculator finance en"
  },
  {
    "name": "Angle Converter",
    "path": "/angle-converter",
    "category": "Converters",
    "lang": "en",
    "tags": "angle converter angle converter converters en"
  },
  {
    "name": "Area Converter: Land & Real Estate Surface Calculator",
    "path": "/area",
    "category": "Converters",
    "lang": "en",
    "tags": "area area converter land real estate surface calculator converters en"
  },
  {
    "name": "Auto Loan Calculator",
    "path": "/auto-loan-calculator",
    "category": "Finance",
    "lang": "en",
    "tags": "auto loan calculator auto loan calculator finance en"
  },
  {
    "name": "BMR Calculator (Mifflin-St Jeor)",
    "path": "/bmr-calculator",
    "category": "Health",
    "lang": "en",
    "tags": "bmr calculator bmr calculator mifflin st jeor health en"
  },
  {
    "name": "Body Fat Percentage Calculator (U.S. Navy Method)",
    "path": "/body-fat-percentage-calculator",
    "category": "Health",
    "lang": "en",
    "tags": "body fat percentage calculator body fat percentage calculator u s navy method health en"
  },
  {
    "name": "Calorie Deficit Calculator",
    "path": "/calorie-deficit-calculator",
    "category": "Health",
    "lang": "en",
    "tags": "calorie deficit calculator calorie deficit calculator health en"
  },
  {
    "name": "Car Depreciation Calculator",
    "path": "/car-depreciation-calculator",
    "category": "Finance",
    "lang": "en",
    "tags": "car depreciation calculator car depreciation calculator finance en"
  },
  {
    "name": "Circle Calculator",
    "path": "/circle-calculator",
    "category": "Math & Tools",
    "lang": "en",
    "tags": "circle calculator circle calculator math tools en"
  },
  {
    "name": "Color Converter (HEX / RGB / HSL)",
    "path": "/color-converter",
    "category": "Converters",
    "lang": "en",
    "tags": "color converter color converter hex rgb hsl converters en"
  },
  {
    "name": "Compound Interest Calculator",
    "path": "/compound-interest-calculator",
    "category": "Finance",
    "lang": "en",
    "tags": "compound interest calculator compound interest calculator finance en"
  },
  {
    "name": "Concrete Calculator",
    "path": "/concrete-calculator",
    "category": "Construction",
    "lang": "en",
    "tags": "concrete calculator concrete calculator construction en"
  },
  {
    "name": "Currency Converter: Live Foreign Exchange Rate Calculator",
    "path": "/currency",
    "category": "Converters",
    "lang": "en",
    "tags": "currency currency converter live foreign exchange rate calculator converters en"
  },
  {
    "name": "Days Between Dates Calculator",
    "path": "/days-between-dates-calculator",
    "category": "Math & Tools",
    "lang": "en",
    "tags": "days between dates calculator days between dates calculator math tools en"
  },
  {
    "name": "Debt Snowball & Avalanche Calculator",
    "path": "/debt-snowball-calculator",
    "category": "Finance",
    "lang": "en",
    "tags": "debt snowball calculator debt snowball avalanche calculator finance en"
  },
  {
    "name": "Discount & Sale Price Calculator",
    "path": "/discount-calculator",
    "category": "Finance",
    "lang": "en",
    "tags": "discount calculator discount sale price calculator finance en"
  },
  {
    "name": "Down Payment Calculator",
    "path": "/down-payment-calculator",
    "category": "Finance",
    "lang": "en",
    "tags": "down payment calculator down payment calculator finance en"
  },
  {
    "name": "Energy Converter",
    "path": "/energy-converter",
    "category": "Converters",
    "lang": "en",
    "tags": "energy converter energy converter converters en"
  },
  {
    "name": "Factor Calculator",
    "path": "/factor-calculator",
    "category": "Math & Tools",
    "lang": "en",
    "tags": "factor calculator factor calculator math tools en"
  },
  {
    "name": "File & Media Converter: In-Browser Image & Storage Utilities",
    "path": "/file-media",
    "category": "Converters",
    "lang": "en",
    "tags": "file media file media converter in browser image storage utilities converters en"
  },
  {
    "name": "Fraction Calculator",
    "path": "/fraction-calculator",
    "category": "Math & Tools",
    "lang": "en",
    "tags": "fraction calculator fraction calculator math tools en"
  },
  {
    "name": "Frequency Converter",
    "path": "/frequency-converter",
    "category": "Converters",
    "lang": "en",
    "tags": "frequency converter frequency converter converters en"
  },
  {
    "name": "Fuel Economy Converter",
    "path": "/fuel-economy-converter",
    "category": "Converters",
    "lang": "en",
    "tags": "fuel economy converter fuel economy converter converters en"
  },
  {
    "name": "GCF & LCM Calculator",
    "path": "/gcf-and-lcm",
    "category": "Math & Tools",
    "lang": "en",
    "tags": "gcf and lcm gcf lcm calculator math tools en"
  },
  {
    "name": "College GPA Calculator",
    "path": "/gpa-calculator",
    "category": "Math & Tools",
    "lang": "en",
    "tags": "gpa calculator college gpa calculator math tools en"
  },
  {
    "name": "Grade Calculator",
    "path": "/grade-calculator",
    "category": "Math & Tools",
    "lang": "en",
    "tags": "grade calculator grade calculator math tools en"
  },
  {
    "name": "Ideal Weight Calculator",
    "path": "/ideal-weight-calculator",
    "category": "Health",
    "lang": "en",
    "tags": "ideal weight calculator ideal weight calculator health en"
  },
  {
    "name": "Indian Units Converter: Traditional Land & Numbering System",
    "path": "/indian-units",
    "category": "Converters",
    "lang": "en",
    "tags": "indian units indian units converter traditional land numbering system converters en"
  },
  {
    "name": "Inflation Calculator",
    "path": "/inflation-calculator",
    "category": "Math & Tools",
    "lang": "en",
    "tags": "inflation calculator inflation calculator math tools en"
  },
  {
    "name": "Investment Calculator",
    "path": "/investment-calculator",
    "category": "Finance",
    "lang": "en",
    "tags": "investment calculator investment calculator finance en"
  },
  {
    "name": "Length Converter: Metric & Imperial Distance Calculator",
    "path": "/length",
    "category": "Converters",
    "lang": "en",
    "tags": "length length converter metric imperial distance calculator converters en"
  },
  {
    "name": "Loan Calculator",
    "path": "/loan-calculator",
    "category": "Finance",
    "lang": "en",
    "tags": "loan calculator loan calculator finance en"
  },
  {
    "name": "Loan Payoff Calculator",
    "path": "/loan-payoff-calculator",
    "category": "Finance",
    "lang": "en",
    "tags": "loan payoff calculator loan payoff calculator finance en"
  },
  {
    "name": "Macro Calculator",
    "path": "/macro-calculator",
    "category": "Health",
    "lang": "en",
    "tags": "macro calculator macro calculator health en"
  },
  {
    "name": "Margin Calculator",
    "path": "/margin-calculator",
    "category": "Finance",
    "lang": "en",
    "tags": "margin calculator margin calculator finance en"
  },
  {
    "name": "Margin & Markup Calculator",
    "path": "/margin-markup-calculator",
    "category": "Finance",
    "lang": "en",
    "tags": "margin markup calculator margin markup calculator finance en"
  },
  {
    "name": "Mortgage Calculator",
    "path": "/mortgage-calculator",
    "category": "Finance",
    "lang": "en",
    "tags": "mortgage calculator mortgage calculator finance en"
  },
  {
    "name": "Net Worth Calculator",
    "path": "/net-worth-calculator",
    "category": "Finance",
    "lang": "en",
    "tags": "net worth calculator net worth calculator finance en"
  },
  {
    "name": "Number Base Converter",
    "path": "/number-base-converter",
    "category": "Converters",
    "lang": "en",
    "tags": "number base converter number base converter converters en"
  },
  {
    "name": "Ovulation Calculator",
    "path": "/ovulation-calculator",
    "category": "Math & Tools",
    "lang": "en",
    "tags": "ovulation calculator ovulation calculator math tools en"
  },
  {
    "name": "Pace Calculator",
    "path": "/pace-calculator",
    "category": "Health",
    "lang": "en",
    "tags": "pace calculator pace calculator health en"
  },
  {
    "name": "Percentage Calculator",
    "path": "/percentage-calculator",
    "category": "Math & Tools",
    "lang": "en",
    "tags": "percentage calculator percentage calculator math tools en"
  },
  {
    "name": "Pregnancy Due Date Calculator",
    "path": "/pregnancy-calculator",
    "category": "Health",
    "lang": "en",
    "tags": "pregnancy calculator pregnancy due date calculator health en"
  },
  {
    "name": "Pressure Converter",
    "path": "/pressure",
    "category": "Converters",
    "lang": "en",
    "tags": "pressure pressure converter converters en"
  },
  {
    "name": "Probability Calculator",
    "path": "/probability-calculator",
    "category": "Math & Tools",
    "lang": "en",
    "tags": "probability calculator probability calculator math tools en"
  },
  {
    "name": "Pythagorean Theorem Calculator",
    "path": "/pythagorean-theorem-calculator",
    "category": "Math & Tools",
    "lang": "en",
    "tags": "pythagorean theorem calculator pythagorean theorem calculator math tools en"
  },
  {
    "name": "Quadratic Formula Calculator",
    "path": "/quadratic-formula-calculator",
    "category": "Math & Tools",
    "lang": "en",
    "tags": "quadratic formula calculator quadratic formula calculator math tools en"
  },
  {
    "name": "Ratio Calculator",
    "path": "/ratio-calculator",
    "category": "Math & Tools",
    "lang": "en",
    "tags": "ratio calculator ratio calculator math tools en"
  },
  {
    "name": "Refinance Calculator",
    "path": "/refinance-calculator",
    "category": "Finance",
    "lang": "en",
    "tags": "refinance calculator refinance calculator finance en"
  },
  {
    "name": "Retirement Calculator",
    "path": "/retirement-calculator",
    "category": "Finance",
    "lang": "en",
    "tags": "retirement calculator retirement calculator finance en"
  },
  {
    "name": "ROI Calculator",
    "path": "/roi-calculator",
    "category": "Finance",
    "lang": "en",
    "tags": "roi calculator roi calculator finance en"
  },
  {
    "name": "Roman Numeral Converter",
    "path": "/roman-numeral-converter",
    "category": "Converters",
    "lang": "en",
    "tags": "roman numeral converter roman numeral converter converters en"
  },
  {
    "name": "Roth IRA Calculator",
    "path": "/roth-ira-calculator",
    "category": "Math & Tools",
    "lang": "en",
    "tags": "roth ira calculator roth ira calculator math tools en"
  },
  {
    "name": "UK Salary Calculator: Take-Home Pay & 2026/27 Tax",
    "path": "/salary-calculator-uk",
    "category": "Finance",
    "lang": "en",
    "tags": "salary calculator uk uk salary calculator take home pay 2026 27 tax finance en"
  },
  {
    "name": "Salary to Hourly Calculator",
    "path": "/salary-to-hourly",
    "category": "Finance",
    "lang": "en",
    "tags": "salary to hourly salary to hourly calculator finance en"
  },
  {
    "name": "Sales Tax Calculator",
    "path": "/sales-tax-calculator",
    "category": "Finance",
    "lang": "en",
    "tags": "sales tax calculator sales tax calculator finance en"
  },
  {
    "name": "Savings Goal Calculator",
    "path": "/savings-goal-calculator",
    "category": "Math & Tools",
    "lang": "en",
    "tags": "savings goal calculator savings goal calculator math tools en"
  },
  {
    "name": "Scientific Calculator Online",
    "path": "/scientific-calculator",
    "category": "Math & Tools",
    "lang": "en",
    "tags": "scientific calculator scientific calculator online math tools en"
  },
  {
    "name": "Simple Interest Calculator",
    "path": "/simple-interest-calculator",
    "category": "Finance",
    "lang": "en",
    "tags": "simple interest calculator simple interest calculator finance en"
  },
  {
    "name": "Sleep Cycle Calculator",
    "path": "/sleep-calculator",
    "category": "Health",
    "lang": "en",
    "tags": "sleep calculator sleep cycle calculator health en"
  },
  {
    "name": "Slope Calculator",
    "path": "/slope-calculator",
    "category": "Math & Tools",
    "lang": "en",
    "tags": "slope calculator slope calculator math tools en"
  },
  {
    "name": "Speed Converter: Velocity & Speed Limit Calculator",
    "path": "/speed",
    "category": "Converters",
    "lang": "en",
    "tags": "speed speed converter velocity speed limit calculator converters en"
  },
  {
    "name": "Square Footage Calculator",
    "path": "/square-footage-calculator",
    "category": "Construction",
    "lang": "en",
    "tags": "square footage calculator square footage calculator construction en"
  },
  {
    "name": "Standard Deviation Calculator",
    "path": "/standard-deviation-calculator",
    "category": "Math & Tools",
    "lang": "en",
    "tags": "standard deviation calculator standard deviation calculator math tools en"
  },
  {
    "name": "Subnet Calculator (CIDR)",
    "path": "/subnet-calculator",
    "category": "Math & Tools",
    "lang": "en",
    "tags": "subnet calculator subnet calculator cidr math tools en"
  },
  {
    "name": "TDEE Calculator",
    "path": "/tdee-calculator",
    "category": "Health",
    "lang": "en",
    "tags": "tdee calculator tdee calculator health en"
  },
  {
    "name": "Temperature Converter: Celsius, Fahrenheit & Kelvin Scales",
    "path": "/temperature",
    "category": "Converters",
    "lang": "en",
    "tags": "temperature temperature converter celsius fahrenheit kelvin scales converters en"
  },
  {
    "name": "Text / ASCII to Binary & Hex Converter",
    "path": "/text-binary-converter",
    "category": "Converters",
    "lang": "en",
    "tags": "text binary converter text ascii to binary hex converter converters en"
  },
  {
    "name": "Time Calculator",
    "path": "/time-calculator",
    "category": "Math & Tools",
    "lang": "en",
    "tags": "time calculator time calculator math tools en"
  },
  {
    "name": "Time Card Calculator",
    "path": "/time-card-calculator",
    "category": "Finance",
    "lang": "en",
    "tags": "time card calculator time card calculator finance en"
  },
  {
    "name": "Time & Duration Converter: Hours, Days & Weeks Calculator",
    "path": "/time-duration",
    "category": "Converters",
    "lang": "en",
    "tags": "time duration time duration converter hours days weeks calculator converters en"
  },
  {
    "name": "Time Zone Converter: Global World Clock & Meeting Planner",
    "path": "/time-zone",
    "category": "Converters",
    "lang": "en",
    "tags": "time zone time zone converter global world clock meeting planner converters en"
  },
  {
    "name": "Tip Calculator",
    "path": "/tip-calculator",
    "category": "Finance",
    "lang": "en",
    "tags": "tip calculator tip calculator finance en"
  },
  {
    "name": "Torque Converter",
    "path": "/torque-converter",
    "category": "Converters",
    "lang": "en",
    "tags": "torque converter torque converter converters en"
  },
  {
    "name": "Triangle Calculator",
    "path": "/triangle-calculator",
    "category": "Converters",
    "lang": "en",
    "tags": "triangle calculator triangle calculator converters en"
  },
  {
    "name": "Volume Calculator (3D Shapes)",
    "path": "/volume-calculator",
    "category": "Math & Tools",
    "lang": "en",
    "tags": "volume calculator volume calculator 3d shapes math tools en"
  },
  {
    "name": "Volume & Capacity Converter: Fluid & Cooking Calculator",
    "path": "/volume-capacity",
    "category": "Converters",
    "lang": "en",
    "tags": "volume capacity volume capacity converter fluid cooking calculator converters en"
  },
  {
    "name": "Water Intake Calculator",
    "path": "/water-intake-calculator",
    "category": "Health",
    "lang": "en",
    "tags": "water intake calculator water intake calculator health en"
  },
  {
    "name": "Weight & Mass Converter: Metric, Imperial & British Stone",
    "path": "/weight-mass",
    "category": "Converters",
    "lang": "en",
    "tags": "weight mass weight mass converter metric imperial british stone converters en"
  },
  {
    "name": "Convertidor de Área: Calculadora de Superficie y Terrenos",
    "path": "/es/area",
    "category": "Converters",
    "lang": "es",
    "tags": "es area convertidor de área calculadora de superficie y terrenos converters es"
  },
  {
    "name": "Calculadora de Amortización",
    "path": "/es/calculadora-amortizacion",
    "category": "Finance",
    "lang": "es",
    "tags": "es calculadora amortizacion calculadora de amortización finance es"
  },
  {
    "name": "Calculadora de TMB (BMR)",
    "path": "/es/calculadora-bmr",
    "category": "Health",
    "lang": "es",
    "tags": "es calculadora bmr calculadora de tmb bmr health es"
  },
  {
    "name": "Calculadora Bola de Nieve y Avalancha de Deudas",
    "path": "/es/calculadora-bola-nieve-deudas",
    "category": "Math & Tools",
    "lang": "es",
    "tags": "es calculadora bola nieve deudas calculadora bola de nieve y avalancha de deudas math tools es"
  },
  {
    "name": "Calculadora de Calificaciones",
    "path": "/es/calculadora-calificaciones",
    "category": "Math & Tools",
    "lang": "es",
    "tags": "es calculadora calificaciones calculadora de calificaciones math tools es"
  },
  {
    "name": "Calculadora Científica Online",
    "path": "/es/calculadora-cientifica",
    "category": "Math & Tools",
    "lang": "es",
    "tags": "es calculadora cientifica calculadora científica online math tools es"
  },
  {
    "name": "Calculadora de Círculo",
    "path": "/es/calculadora-circulo",
    "category": "Math & Tools",
    "lang": "es",
    "tags": "es calculadora circulo calculadora de círculo math tools es"
  },
  {
    "name": "Calculadora de Consumo de Agua",
    "path": "/es/calculadora-consumo-agua",
    "category": "Math & Tools",
    "lang": "es",
    "tags": "es calculadora consumo agua calculadora de consumo de agua math tools es"
  },
  {
    "name": "Calculadora de Déficit Calórico",
    "path": "/es/calculadora-deficit-calorico",
    "category": "Math & Tools",
    "lang": "es",
    "tags": "es calculadora deficit calorico calculadora de déficit calórico math tools es"
  },
  {
    "name": "Calculadora de Depreciación de Auto",
    "path": "/es/calculadora-depreciacion-auto",
    "category": "Math & Tools",
    "lang": "es",
    "tags": "es calculadora depreciacion auto calculadora de depreciación de auto math tools es"
  },
  {
    "name": "Calculadora de Descuento y Precio de Oferta",
    "path": "/es/calculadora-descuento",
    "category": "Math & Tools",
    "lang": "es",
    "tags": "es calculadora descuento calculadora de descuento y precio de oferta math tools es"
  },
  {
    "name": "Calculadora de Desviación Estándar",
    "path": "/es/calculadora-desviacion-estandar",
    "category": "Math & Tools",
    "lang": "es",
    "tags": "es calculadora desviacion estandar calculadora de desviación estándar math tools es"
  },
  {
    "name": "Calculadora de Días Entre Fechas",
    "path": "/es/calculadora-dias-entre-fechas",
    "category": "Math & Tools",
    "lang": "es",
    "tags": "es calculadora dias entre fechas calculadora de días entre fechas math tools es"
  },
  {
    "name": "Calculadora de Edad: Edad Cronológica Exacta y Fechas",
    "path": "/es/calculadora-edad",
    "category": "Math & Tools",
    "lang": "es",
    "tags": "es calculadora edad calculadora de edad edad cronológica exacta y fechas math tools es"
  },
  {
    "name": "Calculadora de Embarazo",
    "path": "/es/calculadora-embarazo",
    "category": "Math & Tools",
    "lang": "es",
    "tags": "es calculadora embarazo calculadora de embarazo math tools es"
  },
  {
    "name": "Calculadora de Factores",
    "path": "/es/calculadora-factores",
    "category": "Math & Tools",
    "lang": "es",
    "tags": "es calculadora factores calculadora de factores math tools es"
  },
  {
    "name": "Calculadora de Fórmula Cuadrática",
    "path": "/es/calculadora-formula-cuadratica",
    "category": "Math & Tools",
    "lang": "es",
    "tags": "es calculadora formula cuadratica calculadora de fórmula cuadrática math tools es"
  },
  {
    "name": "Calculadora de Fracciones",
    "path": "/es/calculadora-fracciones",
    "category": "Math & Tools",
    "lang": "es",
    "tags": "es calculadora fracciones calculadora de fracciones math tools es"
  },
  {
    "name": "Calculadora de Hipoteca: Cuota Mensual y Amortización",
    "path": "/es/calculadora-hipoteca",
    "category": "Finance",
    "lang": "es",
    "tags": "es calculadora hipoteca calculadora de hipoteca cuota mensual y amortización finance es"
  },
  {
    "name": "Calculadora de Hormigón",
    "path": "/es/calculadora-hormigon",
    "category": "Construction",
    "lang": "es",
    "tags": "es calculadora hormigon calculadora de hormigón construction es"
  },
  {
    "name": "Calculadora de Impuestos sobre Ventas",
    "path": "/es/calculadora-impuestos-ventas",
    "category": "Math & Tools",
    "lang": "es",
    "tags": "es calculadora impuestos ventas calculadora de impuestos sobre ventas math tools es"
  },
  {
    "name": "Calculadora de Inflación",
    "path": "/es/calculadora-inflacion",
    "category": "Math & Tools",
    "lang": "es",
    "tags": "es calculadora inflacion calculadora de inflación math tools es"
  },
  {
    "name": "Calculadora de Interés Compuesto: Proyección de Ahorro",
    "path": "/es/calculadora-interes-compuesto",
    "category": "Math & Tools",
    "lang": "es",
    "tags": "es calculadora interes compuesto calculadora de interés compuesto proyección de ahorro math tools es"
  },
  {
    "name": "Calculadora de Interés Simple",
    "path": "/es/calculadora-interes-simple",
    "category": "Math & Tools",
    "lang": "es",
    "tags": "es calculadora interes simple calculadora de interés simple math tools es"
  },
  {
    "name": "Calculadora de Inversiones",
    "path": "/es/calculadora-inversion",
    "category": "Math & Tools",
    "lang": "es",
    "tags": "es calculadora inversion calculadora de inversiones math tools es"
  },
  {
    "name": "Calculadora de Jubilación",
    "path": "/es/calculadora-jubilacion",
    "category": "Math & Tools",
    "lang": "es",
    "tags": "es calculadora jubilacion calculadora de jubilación math tools es"
  },
  {
    "name": "Calculadora de Macros",
    "path": "/es/calculadora-macros",
    "category": "Health",
    "lang": "es",
    "tags": "es calculadora macros calculadora de macros health es"
  },
  {
    "name": "Calculadora de Margen y Margen Comercial (Markup)",
    "path": "/es/calculadora-margen-margen-comercial",
    "category": "Math & Tools",
    "lang": "es",
    "tags": "es calculadora margen margen comercial calculadora de margen y margen comercial markup math tools es"
  },
  {
    "name": "Calculadora de Margen de Beneficio",
    "path": "/es/calculadora-margen",
    "category": "Math & Tools",
    "lang": "es",
    "tags": "es calculadora margen calculadora de margen de beneficio math tools es"
  },
  {
    "name": "Calculadora de MCD y MCM",
    "path": "/es/calculadora-mcd-mcm",
    "category": "Math & Tools",
    "lang": "es",
    "tags": "es calculadora mcd mcm calculadora de mcd y mcm math tools es"
  },
  {
    "name": "Calculadora de Meta de Ahorro",
    "path": "/es/calculadora-meta-ahorro",
    "category": "Math & Tools",
    "lang": "es",
    "tags": "es calculadora meta ahorro calculadora de meta de ahorro math tools es"
  },
  {
    "name": "Calculadora de Metros Cuadrados",
    "path": "/es/calculadora-metros-cuadrados",
    "category": "Math & Tools",
    "lang": "es",
    "tags": "es calculadora metros cuadrados calculadora de metros cuadrados math tools es"
  },
  {
    "name": "Calculadora de Ovulación",
    "path": "/es/calculadora-ovulacion",
    "category": "Math & Tools",
    "lang": "es",
    "tags": "es calculadora ovulacion calculadora de ovulación math tools es"
  },
  {
    "name": "Calculadora de Pago Inicial",
    "path": "/es/calculadora-pago-inicial",
    "category": "Math & Tools",
    "lang": "es",
    "tags": "es calculadora pago inicial calculadora de pago inicial math tools es"
  },
  {
    "name": "Calculadora de Pago de Préstamos y Deudas",
    "path": "/es/calculadora-pago-prestamo",
    "category": "Math & Tools",
    "lang": "es",
    "tags": "es calculadora pago prestamo calculadora de pago de préstamos y deudas math tools es"
  },
  {
    "name": "Calculadora de Patrimonio Neto",
    "path": "/es/calculadora-patrimonio-neto",
    "category": "Math & Tools",
    "lang": "es",
    "tags": "es calculadora patrimonio neto calculadora de patrimonio neto math tools es"
  },
  {
    "name": "Calculadora de Pendiente",
    "path": "/es/calculadora-pendiente",
    "category": "Math & Tools",
    "lang": "es",
    "tags": "es calculadora pendiente calculadora de pendiente math tools es"
  },
  {
    "name": "Calculadora de Peso Ideal",
    "path": "/es/calculadora-peso-ideal",
    "category": "Math & Tools",
    "lang": "es",
    "tags": "es calculadora peso ideal calculadora de peso ideal math tools es"
  },
  {
    "name": "Calculadora de Porcentaje de Grasa Corporal",
    "path": "/es/calculadora-porcentaje-grasa-corporal",
    "category": "Math & Tools",
    "lang": "es",
    "tags": "es calculadora porcentaje grasa corporal calculadora de porcentaje de grasa corporal math tools es"
  },
  {
    "name": "Calculadora de Porcentajes: Herramienta Matemática Online",
    "path": "/es/calculadora-porcentajes",
    "category": "Math & Tools",
    "lang": "es",
    "tags": "es calculadora porcentajes calculadora de porcentajes herramienta matemática online math tools es"
  },
  {
    "name": "Calculadora de Préstamo de Auto",
    "path": "/es/calculadora-prestamo-auto",
    "category": "Math & Tools",
    "lang": "es",
    "tags": "es calculadora prestamo auto calculadora de préstamo de auto math tools es"
  },
  {
    "name": "Calculadora de Préstamos Personales",
    "path": "/es/calculadora-prestamos",
    "category": "Math & Tools",
    "lang": "es",
    "tags": "es calculadora prestamos calculadora de préstamos personales math tools es"
  },
  {
    "name": "Calculadora de Probabilidad",
    "path": "/es/calculadora-probabilidad",
    "category": "Math & Tools",
    "lang": "es",
    "tags": "es calculadora probabilidad calculadora de probabilidad math tools es"
  },
  {
    "name": "Calculadora de Promedio GPA",
    "path": "/es/calculadora-promedio-gpa",
    "category": "Math & Tools",
    "lang": "es",
    "tags": "es calculadora promedio gpa calculadora de promedio gpa math tools es"
  },
  {
    "name": "Calculadora de Propinas",
    "path": "/es/calculadora-propinas",
    "category": "Math & Tools",
    "lang": "es",
    "tags": "es calculadora propinas calculadora de propinas math tools es"
  },
  {
    "name": "Calculadora de Proporciones y Razones",
    "path": "/es/calculadora-proporciones",
    "category": "Math & Tools",
    "lang": "es",
    "tags": "es calculadora proporciones calculadora de proporciones y razones math tools es"
  },
  {
    "name": "Calculadora de Refinanciamiento",
    "path": "/es/calculadora-refinanciamiento",
    "category": "Finance",
    "lang": "es",
    "tags": "es calculadora refinanciamiento calculadora de refinanciamiento finance es"
  },
  {
    "name": "Calculadora de Retorno de Inversión (ROI)",
    "path": "/es/calculadora-retorno-inversion-roi",
    "category": "Finance",
    "lang": "es",
    "tags": "es calculadora retorno inversion roi calculadora de retorno de inversión roi finance es"
  },
  {
    "name": "Calculadora de Ritmo de Carrera",
    "path": "/es/calculadora-ritmo",
    "category": "Math & Tools",
    "lang": "es",
    "tags": "es calculadora ritmo calculadora de ritmo de carrera math tools es"
  },
  {
    "name": "Calculadora Roth IRA",
    "path": "/es/calculadora-roth-ira",
    "category": "Math & Tools",
    "lang": "es",
    "tags": "es calculadora roth ira calculadora roth ira math tools es"
  },
  {
    "name": "Calculadora de Salario a Tarifa por Hora",
    "path": "/es/calculadora-salario-por-hora",
    "category": "Finance",
    "lang": "es",
    "tags": "es calculadora salario por hora calculadora de salario a tarifa por hora finance es"
  },
  {
    "name": "Calculadora de Subredes IPv4",
    "path": "/es/calculadora-subred",
    "category": "Math & Tools",
    "lang": "es",
    "tags": "es calculadora subred calculadora de subredes ipv4 math tools es"
  },
  {
    "name": "Calculadora de Sueldo UK: Salario Neto e Impuestos 2026",
    "path": "/es/calculadora-sueldo-uk",
    "category": "Finance",
    "lang": "es",
    "tags": "es calculadora sueldo uk calculadora de sueldo uk salario neto e impuestos 2026 finance es"
  },
  {
    "name": "Calculadora de Sueño",
    "path": "/es/calculadora-sueno",
    "category": "Math & Tools",
    "lang": "es",
    "tags": "es calculadora sueno calculadora de sueño math tools es"
  },
  {
    "name": "Calculadora de Tarjeta de Tiempo",
    "path": "/es/calculadora-tarjeta-tiempo",
    "category": "Math & Tools",
    "lang": "es",
    "tags": "es calculadora tarjeta tiempo calculadora de tarjeta de tiempo math tools es"
  },
  {
    "name": "Calculadora de Gasto Energético Diario (TDEE)",
    "path": "/es/calculadora-tdee",
    "category": "Health",
    "lang": "es",
    "tags": "es calculadora tdee calculadora de gasto energético diario tdee health es"
  },
  {
    "name": "Calculadora del Teorema de Pitágoras",
    "path": "/es/calculadora-teorema-pitagoras",
    "category": "Math & Tools",
    "lang": "es",
    "tags": "es calculadora teorema pitagoras calculadora del teorema de pitágoras math tools es"
  },
  {
    "name": "Calculadora de Tiempo y Horas",
    "path": "/es/calculadora-tiempo",
    "category": "Math & Tools",
    "lang": "es",
    "tags": "es calculadora tiempo calculadora de tiempo y horas math tools es"
  },
  {
    "name": "Calculadora de Triángulos",
    "path": "/es/calculadora-triangulos",
    "category": "Converters",
    "lang": "es",
    "tags": "es calculadora triangulos calculadora de triángulos converters es"
  },
  {
    "name": "Calculadora de Volumen (Figuras 3D)",
    "path": "/es/calculadora-volumen",
    "category": "Math & Tools",
    "lang": "es",
    "tags": "es calculadora volumen calculadora de volumen figuras 3d math tools es"
  },
  {
    "name": "Conversor de Ángulos",
    "path": "/es/conversor-angulos",
    "category": "Converters",
    "lang": "es",
    "tags": "es conversor angulos conversor de ángulos converters es"
  },
  {
    "name": "Conversor de Colores (HEX / RGB / HSL)",
    "path": "/es/conversor-colores",
    "category": "Converters",
    "lang": "es",
    "tags": "es conversor colores conversor de colores hex rgb hsl converters es"
  },
  {
    "name": "Conversor de Consumo de Combustible",
    "path": "/es/conversor-consumo-combustible",
    "category": "Converters",
    "lang": "es",
    "tags": "es conversor consumo combustible conversor de consumo de combustible converters es"
  },
  {
    "name": "Conversor de Frecuencia",
    "path": "/es/conversor-frecuencia",
    "category": "Converters",
    "lang": "es",
    "tags": "es conversor frecuencia conversor de frecuencia converters es"
  },
  {
    "name": "Conversor de Par Motor (Torque)",
    "path": "/es/conversor-par-motor",
    "category": "Converters",
    "lang": "es",
    "tags": "es conversor par motor conversor de par motor torque converters es"
  },
  {
    "name": "Conversor de Texto / ASCII a Binario y Hex",
    "path": "/es/conversor-texto-binario",
    "category": "Converters",
    "lang": "es",
    "tags": "es conversor texto binario conversor de texto ascii a binario y hex converters es"
  },
  {
    "name": "Convertidor de Base Numérica",
    "path": "/es/convertidor-base-numerica",
    "category": "Converters",
    "lang": "es",
    "tags": "es convertidor base numerica convertidor de base numérica converters es"
  },
  {
    "name": "Convertidor de Energía",
    "path": "/es/convertidor-energia",
    "category": "Converters",
    "lang": "es",
    "tags": "es convertidor energia convertidor de energía converters es"
  },
  {
    "name": "Convertidor de Números Romanos",
    "path": "/es/convertidor-numeros-romanos",
    "category": "Converters",
    "lang": "es",
    "tags": "es convertidor numeros romanos convertidor de números romanos converters es"
  },
  {
    "name": "Convertidor de Divisas: Calculadora de Tipos de Cambio",
    "path": "/es/currency",
    "category": "Converters",
    "lang": "es",
    "tags": "es currency convertidor de divisas calculadora de tipos de cambio converters es"
  },
  {
    "name": "Convertidor de Archivos y Medios: Herramientas en el Navegador",
    "path": "/es/file-media",
    "category": "Converters",
    "lang": "es",
    "tags": "es file media convertidor de archivos y medios herramientas en el navegador converters es"
  },
  {
    "name": "Convertidor de Longitud: Distancias Métricas e Imperiales",
    "path": "/es/length",
    "category": "Converters",
    "lang": "es",
    "tags": "es length convertidor de longitud distancias métricas e imperiales converters es"
  },
  {
    "name": "Convertidor de Presión",
    "path": "/es/pressure",
    "category": "Converters",
    "lang": "es",
    "tags": "es pressure convertidor de presión converters es"
  },
  {
    "name": "Convertidor de Velocidad: Rapidez y Límites de Tráfico",
    "path": "/es/speed",
    "category": "Converters",
    "lang": "es",
    "tags": "es speed convertidor de velocidad rapidez y límites de tráfico converters es"
  },
  {
    "name": "Convertidor de Temperatura: Escalas Celsius, Fahrenheit y Kelvin",
    "path": "/es/temperature",
    "category": "Converters",
    "lang": "es",
    "tags": "es temperature convertidor de temperatura escalas celsius fahrenheit y kelvin converters es"
  },
  {
    "name": "Convertidor de Tiempo y Duración: Horas, Días y Semanas",
    "path": "/es/time-duration",
    "category": "Converters",
    "lang": "es",
    "tags": "es time duration convertidor de tiempo y duración horas días y semanas converters es"
  },
  {
    "name": "Convertidor de Zona Horaria: Reloj Mundial y Planificador",
    "path": "/es/time-zone",
    "category": "Converters",
    "lang": "es",
    "tags": "es time zone convertidor de zona horaria reloj mundial y planificador converters es"
  },
  {
    "name": "Conversor de Unidades Indias (Tierras, Números y Oro)",
    "path": "/es/unidades-indias",
    "category": "Converters",
    "lang": "es",
    "tags": "es unidades indias conversor de unidades indias tierras números y oro converters es"
  },
  {
    "name": "Convertidor de Volumen y Capacidad: Líquidos y Cocina",
    "path": "/es/volume-capacity",
    "category": "Converters",
    "lang": "es",
    "tags": "es volume capacity convertidor de volumen y capacidad líquidos y cocina converters es"
  },
  {
    "name": "Convertidor de Peso y Masa: Kilogramos, Libras y Stones",
    "path": "/es/weight-mass",
    "category": "Converters",
    "lang": "es",
    "tags": "es weight mass convertidor de peso y masa kilogramos libras y stones converters es"
  },
  {
    "name": "Altersrechner: Genaues Chronologisches Alter Online",
    "path": "/de/altersrechner",
    "category": "Math & Tools",
    "lang": "de",
    "tags": "de altersrechner altersrechner genaues chronologisches alter online math tools de"
  },
  {
    "name": "Arbeitszeitrechner",
    "path": "/de/arbeitszeitrechner",
    "category": "Math & Tools",
    "lang": "de",
    "tags": "de arbeitszeitrechner arbeitszeitrechner math tools de"
  },
  {
    "name": "Flächen-Umrechner: Grundstücks- & Immobilien-Flächenrechner",
    "path": "/de/area",
    "category": "Converters",
    "lang": "de",
    "tags": "de area flächen umrechner grundstücks immobilien flächenrechner converters de"
  },
  {
    "name": "Autokreditrechner",
    "path": "/de/autokreditrechner",
    "category": "Finance",
    "lang": "de",
    "tags": "de autokreditrechner autokreditrechner finance de"
  },
  {
    "name": "Betonrechner",
    "path": "/de/betonrechner",
    "category": "Construction",
    "lang": "de",
    "tags": "de betonrechner betonrechner construction de"
  },
  {
    "name": "Grundumsatz-Rechner (BMR)",
    "path": "/de/bmr-rechner",
    "category": "Health",
    "lang": "de",
    "tags": "de bmr rechner grundumsatz rechner bmr health de"
  },
  {
    "name": "Bruchrechner",
    "path": "/de/bruchrechner",
    "category": "Math & Tools",
    "lang": "de",
    "tags": "de bruchrechner bruchrechner math tools de"
  },
  {
    "name": "Währungsrechner: Devisenkurse & Wechselkursrechner",
    "path": "/de/currency",
    "category": "Converters",
    "lang": "de",
    "tags": "de currency währungsrechner devisenkurse wechselkursrechner converters de"
  },
  {
    "name": "Drehmoment-Umrechner",
    "path": "/de/drehmoment-umrechner",
    "category": "Converters",
    "lang": "de",
    "tags": "de drehmoment umrechner drehmoment umrechner converters de"
  },
  {
    "name": "Dreieck-Rechner",
    "path": "/de/dreieck-rechner",
    "category": "Converters",
    "lang": "de",
    "tags": "de dreieck rechner dreieck rechner converters de"
  },
  {
    "name": "Eigenkapital-Rechner (Anzahlung)",
    "path": "/de/eigenkapital-rechner",
    "category": "Math & Tools",
    "lang": "de",
    "tags": "de eigenkapital rechner eigenkapital rechner anzahlung math tools de"
  },
  {
    "name": "Eisprungrechner",
    "path": "/de/eisprungrechner",
    "category": "Math & Tools",
    "lang": "de",
    "tags": "de eisprungrechner eisprungrechner math tools de"
  },
  {
    "name": "Energieumrechner",
    "path": "/de/energieumrechner",
    "category": "Converters",
    "lang": "de",
    "tags": "de energieumrechner energieumrechner converters de"
  },
  {
    "name": "Faktorenrechner",
    "path": "/de/faktorenrechner",
    "category": "Math & Tools",
    "lang": "de",
    "tags": "de faktorenrechner faktorenrechner math tools de"
  },
  {
    "name": "Farb-Umrechner (HEX / RGB / HSL)",
    "path": "/de/farb-umrechner",
    "category": "Converters",
    "lang": "de",
    "tags": "de farb umrechner farb umrechner hex rgb hsl converters de"
  },
  {
    "name": "Datei- & Medien-Konverter: Lokale Bild- und Speicher-Tools",
    "path": "/de/file-media",
    "category": "Converters",
    "lang": "de",
    "tags": "de file media datei medien konverter lokale bild und speicher tools converters de"
  },
  {
    "name": "Frequenz-Umrechner",
    "path": "/de/frequenz-umrechner",
    "category": "Converters",
    "lang": "de",
    "tags": "de frequenz umrechner frequenz umrechner converters de"
  },
  {
    "name": "Gehalt-zu-Stundenlohn-Rechner",
    "path": "/de/gehalt-stundenlohn-rechner",
    "category": "Finance",
    "lang": "de",
    "tags": "de gehalt stundenlohn rechner gehalt zu stundenlohn rechner finance de"
  },
  {
    "name": "Gehaltsrechner UK: Netto Gehalt und Steuern 2026 Berechnen",
    "path": "/de/gehaltsrechner-uk",
    "category": "Finance",
    "lang": "de",
    "tags": "de gehaltsrechner uk gehaltsrechner uk netto gehalt und steuern 2026 berechnen finance de"
  },
  {
    "name": "Gewinnspannen-Rechner",
    "path": "/de/gewinnspannen-rechner",
    "category": "Math & Tools",
    "lang": "de",
    "tags": "de gewinnspannen rechner gewinnspannen rechner math tools de"
  },
  {
    "name": "ggT- und kgV-Rechner",
    "path": "/de/ggt-kgv-rechner",
    "category": "Math & Tools",
    "lang": "de",
    "tags": "de ggt kgv rechner ggt und kgv rechner math tools de"
  },
  {
    "name": "Hypothekenrechner: Monatliche Rate und Tilgungsplan",
    "path": "/de/hypothekenrechner",
    "category": "Math & Tools",
    "lang": "de",
    "tags": "de hypothekenrechner hypothekenrechner monatliche rate und tilgungsplan math tools de"
  },
  {
    "name": "Idealgewicht-Rechner",
    "path": "/de/idealgewicht-rechner",
    "category": "Math & Tools",
    "lang": "de",
    "tags": "de idealgewicht rechner idealgewicht rechner math tools de"
  },
  {
    "name": "Indische Einheiten Umrechner (Land, Zahlen & Gold)",
    "path": "/de/indische-einheiten",
    "category": "Converters",
    "lang": "de",
    "tags": "de indische einheiten indische einheiten umrechner land zahlen gold converters de"
  },
  {
    "name": "Inflationsrechner",
    "path": "/de/inflationsrechner",
    "category": "Math & Tools",
    "lang": "de",
    "tags": "de inflationsrechner inflationsrechner math tools de"
  },
  {
    "name": "Investitionsrechner",
    "path": "/de/investitionsrechner",
    "category": "Finance",
    "lang": "de",
    "tags": "de investitionsrechner investitionsrechner finance de"
  },
  {
    "name": "Kaloriendefizit-Rechner",
    "path": "/de/kaloriendefizit-rechner",
    "category": "Health",
    "lang": "de",
    "tags": "de kaloriendefizit rechner kaloriendefizit rechner health de"
  },
  {
    "name": "Körperfettrechner",
    "path": "/de/koerperfettrechner",
    "category": "Math & Tools",
    "lang": "de",
    "tags": "de koerperfettrechner körperfettrechner math tools de"
  },
  {
    "name": "Kraftstoffverbrauch-Umrechner",
    "path": "/de/kraftstoffverbrauch-umrechner",
    "category": "Converters",
    "lang": "de",
    "tags": "de kraftstoffverbrauch umrechner kraftstoffverbrauch umrechner converters de"
  },
  {
    "name": "Kreditrechner",
    "path": "/de/kreditrechner",
    "category": "Finance",
    "lang": "de",
    "tags": "de kreditrechner kreditrechner finance de"
  },
  {
    "name": "Kredittilgungsrechner",
    "path": "/de/kredittilgungsrechner",
    "category": "Finance",
    "lang": "de",
    "tags": "de kredittilgungsrechner kredittilgungsrechner finance de"
  },
  {
    "name": "Kreisrechner",
    "path": "/de/kreisrechner",
    "category": "Math & Tools",
    "lang": "de",
    "tags": "de kreisrechner kreisrechner math tools de"
  },
  {
    "name": "Längen-Umrechner: Metrische & Imperiale Distanzen",
    "path": "/de/length",
    "category": "Converters",
    "lang": "de",
    "tags": "de length längen umrechner metrische imperiale distanzen converters de"
  },
  {
    "name": "Makrorechner",
    "path": "/de/makrorechner",
    "category": "Math & Tools",
    "lang": "de",
    "tags": "de makrorechner makrorechner math tools de"
  },
  {
    "name": "Marge- & Aufschlag-Rechner",
    "path": "/de/marge-aufschlag-rechner",
    "category": "Math & Tools",
    "lang": "de",
    "tags": "de marge aufschlag rechner marge aufschlag rechner math tools de"
  },
  {
    "name": "Mehrwertsteuerrechner",
    "path": "/de/mehrwertsteuerrechner",
    "category": "Finance",
    "lang": "de",
    "tags": "de mehrwertsteuerrechner mehrwertsteuerrechner finance de"
  },
  {
    "name": "Nettovermögen-Rechner",
    "path": "/de/nettovermoegen-rechner",
    "category": "Math & Tools",
    "lang": "de",
    "tags": "de nettovermoegen rechner nettovermögen rechner math tools de"
  },
  {
    "name": "Notendurchschnitt-Rechner (GPA)",
    "path": "/de/notendurchschnitt-rechner",
    "category": "Math & Tools",
    "lang": "de",
    "tags": "de notendurchschnitt rechner notendurchschnitt rechner gpa math tools de"
  },
  {
    "name": "Notenrechner",
    "path": "/de/notenrechner",
    "category": "Math & Tools",
    "lang": "de",
    "tags": "de notenrechner notenrechner math tools de"
  },
  {
    "name": "Druck-Umrechner: Bar, PSI, Kilopascal & Atmosphäre",
    "path": "/de/pressure",
    "category": "Converters",
    "lang": "de",
    "tags": "de pressure druck umrechner bar psi kilopascal atmosphäre converters de"
  },
  {
    "name": "Prozentrechner: Online Prozent Berechnen mit Formeln",
    "path": "/de/prozentrechner",
    "category": "Math & Tools",
    "lang": "de",
    "tags": "de prozentrechner prozentrechner online prozent berechnen mit formeln math tools de"
  },
  {
    "name": "Satz-des-Pythagoras-Rechner",
    "path": "/de/pythagoras-rechner",
    "category": "Math & Tools",
    "lang": "de",
    "tags": "de pythagoras rechner satz des pythagoras rechner math tools de"
  },
  {
    "name": "Quadratische-Gleichung-Rechner",
    "path": "/de/quadratische-gleichung-rechner",
    "category": "Math & Tools",
    "lang": "de",
    "tags": "de quadratische gleichung rechner quadratische gleichung rechner math tools de"
  },
  {
    "name": "Quadratmeter-Rechner",
    "path": "/de/quadratmeter-rechner",
    "category": "Math & Tools",
    "lang": "de",
    "tags": "de quadratmeter rechner quadratmeter rechner math tools de"
  },
  {
    "name": "Rabatt-Rechner",
    "path": "/de/rabatt-rechner",
    "category": "Math & Tools",
    "lang": "de",
    "tags": "de rabatt rechner rabatt rechner math tools de"
  },
  {
    "name": "Rentenrechner",
    "path": "/de/rentenrechner",
    "category": "Math & Tools",
    "lang": "de",
    "tags": "de rentenrechner rentenrechner math tools de"
  },
  {
    "name": "Römische Zahlen Umrechner",
    "path": "/de/roemische-zahlen-umrechner",
    "category": "Converters",
    "lang": "de",
    "tags": "de roemische zahlen umrechner römische zahlen umrechner converters de"
  },
  {
    "name": "ROI-Rechner (Kapitalrendite)",
    "path": "/de/roi-rechner",
    "category": "Finance",
    "lang": "de",
    "tags": "de roi rechner roi rechner kapitalrendite finance de"
  },
  {
    "name": "Roth-IRA-Rechner",
    "path": "/de/roth-ira-rechner",
    "category": "Math & Tools",
    "lang": "de",
    "tags": "de roth ira rechner roth ira rechner math tools de"
  },
  {
    "name": "Schlafrechner",
    "path": "/de/schlafrechner",
    "category": "Math & Tools",
    "lang": "de",
    "tags": "de schlafrechner schlafrechner math tools de"
  },
  {
    "name": "Schuldenabbau-Rechner (Schneeball & Lawine)",
    "path": "/de/schuldenabbau-rechner",
    "category": "Math & Tools",
    "lang": "de",
    "tags": "de schuldenabbau rechner schuldenabbau rechner schneeball lawine math tools de"
  },
  {
    "name": "Schwangerschaftsrechner",
    "path": "/de/schwangerschaftsrechner",
    "category": "Math & Tools",
    "lang": "de",
    "tags": "de schwangerschaftsrechner schwangerschaftsrechner math tools de"
  },
  {
    "name": "Sparziel-Rechner",
    "path": "/de/sparziel-rechner",
    "category": "Math & Tools",
    "lang": "de",
    "tags": "de sparziel rechner sparziel rechner math tools de"
  },
  {
    "name": "Geschwindigkeits-Umrechner: Tempo & Geschwindigkeitsrechner",
    "path": "/de/speed",
    "category": "Converters",
    "lang": "de",
    "tags": "de speed geschwindigkeits umrechner tempo geschwindigkeitsrechner converters de"
  },
  {
    "name": "Standardabweichung-Rechner",
    "path": "/de/standardabweichung-rechner",
    "category": "Math & Tools",
    "lang": "de",
    "tags": "de standardabweichung rechner standardabweichung rechner math tools de"
  },
  {
    "name": "Steigungsrechner",
    "path": "/de/steigungsrechner",
    "category": "Math & Tools",
    "lang": "de",
    "tags": "de steigungsrechner steigungsrechner math tools de"
  },
  {
    "name": "Subnetzrechner (IPv4)",
    "path": "/de/subnetzrechner",
    "category": "Math & Tools",
    "lang": "de",
    "tags": "de subnetzrechner subnetzrechner ipv4 math tools de"
  },
  {
    "name": "Tage-zwischen-Daten-Rechner",
    "path": "/de/tage-zwischen-daten-rechner",
    "category": "Math & Tools",
    "lang": "de",
    "tags": "de tage zwischen daten rechner tage zwischen daten rechner math tools de"
  },
  {
    "name": "TDEE-Rechner (Gesamtumsatz)",
    "path": "/de/tdee-rechner",
    "category": "Health",
    "lang": "de",
    "tags": "de tdee rechner tdee rechner gesamtumsatz health de"
  },
  {
    "name": "Temperatur-Umrechner: Celsius, Fahrenheit & Kelvin",
    "path": "/de/temperature",
    "category": "Converters",
    "lang": "de",
    "tags": "de temperature temperatur umrechner celsius fahrenheit kelvin converters de"
  },
  {
    "name": "Lauftempo-Rechner (Pace)",
    "path": "/de/tempolaufrechner",
    "category": "Math & Tools",
    "lang": "de",
    "tags": "de tempolaufrechner lauftempo rechner pace math tools de"
  },
  {
    "name": "Text / ASCII zu Binär & Hex Umrechner",
    "path": "/de/text-binaer-umrechner",
    "category": "Converters",
    "lang": "de",
    "tags": "de text binaer umrechner text ascii zu binär hex umrechner converters de"
  },
  {
    "name": "Tilgungsrechner",
    "path": "/de/tilgungsrechner",
    "category": "Math & Tools",
    "lang": "de",
    "tags": "de tilgungsrechner tilgungsrechner math tools de"
  },
  {
    "name": "Zeit- & Dauer-Umrechner: Stunden, Tage & Wochenrechner",
    "path": "/de/time-duration",
    "category": "Converters",
    "lang": "de",
    "tags": "de time duration zeit dauer umrechner stunden tage wochenrechner converters de"
  },
  {
    "name": "Zeitzonen-Umrechner: Weltzeituhr & Globaler Konferenzplaner",
    "path": "/de/time-zone",
    "category": "Converters",
    "lang": "de",
    "tags": "de time zone zeitzonen umrechner weltzeituhr globaler konferenzplaner converters de"
  },
  {
    "name": "Trinkgeldrechner",
    "path": "/de/trinkgeldrechner",
    "category": "Math & Tools",
    "lang": "de",
    "tags": "de trinkgeldrechner trinkgeldrechner math tools de"
  },
  {
    "name": "Umschuldungsrechner",
    "path": "/de/umschuldungsrechner",
    "category": "Math & Tools",
    "lang": "de",
    "tags": "de umschuldungsrechner umschuldungsrechner math tools de"
  },
  {
    "name": "Verhältnisrechner",
    "path": "/de/verhaeltnisrechner",
    "category": "Math & Tools",
    "lang": "de",
    "tags": "de verhaeltnisrechner verhältnisrechner math tools de"
  },
  {
    "name": "Volumen- & Kapazitäts-Umrechner: Flüssigkeiten & Küchenmaße",
    "path": "/de/volume-capacity",
    "category": "Converters",
    "lang": "de",
    "tags": "de volume capacity volumen kapazitäts umrechner flüssigkeiten küchenmaße converters de"
  },
  {
    "name": "Volumen-Rechner (3D-Körper)",
    "path": "/de/volumen-rechner",
    "category": "Math & Tools",
    "lang": "de",
    "tags": "de volumen rechner volumen rechner 3d körper math tools de"
  },
  {
    "name": "Wahrscheinlichkeitsrechner",
    "path": "/de/wahrscheinlichkeitsrechner",
    "category": "Math & Tools",
    "lang": "de",
    "tags": "de wahrscheinlichkeitsrechner wahrscheinlichkeitsrechner math tools de"
  },
  {
    "name": "Wasserbedarf-Rechner",
    "path": "/de/wasserbedarf-rechner",
    "category": "Math & Tools",
    "lang": "de",
    "tags": "de wasserbedarf rechner wasserbedarf rechner math tools de"
  },
  {
    "name": "Gewichts- & Masse-Umrechner: Kilogramm, Pfund & Stone",
    "path": "/de/weight-mass",
    "category": "Converters",
    "lang": "de",
    "tags": "de weight mass gewichts masse umrechner kilogramm pfund stone converters de"
  },
  {
    "name": "Wertverlust-Auto-Rechner",
    "path": "/de/wertverlust-auto-rechner",
    "category": "Math & Tools",
    "lang": "de",
    "tags": "de wertverlust auto rechner wertverlust auto rechner math tools de"
  },
  {
    "name": "Winkel-Umrechner",
    "path": "/de/winkel-umrechner",
    "category": "Converters",
    "lang": "de",
    "tags": "de winkel umrechner winkel umrechner converters de"
  },
  {
    "name": "Wissenschaftlicher Rechner Online",
    "path": "/de/wissenschaftlicher-rechner",
    "category": "Math & Tools",
    "lang": "de",
    "tags": "de wissenschaftlicher rechner wissenschaftlicher rechner online math tools de"
  },
  {
    "name": "Zahlensystem-Umrechner",
    "path": "/de/zahlensystem-umrechner",
    "category": "Converters",
    "lang": "de",
    "tags": "de zahlensystem umrechner zahlensystem umrechner converters de"
  },
  {
    "name": "Zeitrechner",
    "path": "/de/zeitrechner",
    "category": "Math & Tools",
    "lang": "de",
    "tags": "de zeitrechner zeitrechner math tools de"
  },
  {
    "name": "Zinseszinsrechner: Vermögenswachstum und Sparpläne",
    "path": "/de/zinseszins-rechner",
    "category": "Finance",
    "lang": "de",
    "tags": "de zinseszins rechner zinseszinsrechner vermögenswachstum und sparpläne finance de"
  },
  {
    "name": "Einfacher Zinsrechner",
    "path": "/de/zinsrechner-einfach",
    "category": "Finance",
    "lang": "de",
    "tags": "de zinsrechner einfach einfacher zinsrechner finance de"
  },
  {
    "name": "Conversor de Área: Calculadora de Superfície e Terrenos",
    "path": "/pt/area",
    "category": "Converters",
    "lang": "pt",
    "tags": "pt area conversor de área calculadora de superfície e terrenos converters pt"
  },
  {
    "name": "Calculadora de Amortização",
    "path": "/pt/calculadora-amortizacao",
    "category": "Finance",
    "lang": "pt",
    "tags": "pt calculadora amortizacao calculadora de amortização finance pt"
  },
  {
    "name": "Calculadora de Aposentadoria",
    "path": "/pt/calculadora-aposentadoria",
    "category": "Math & Tools",
    "lang": "pt",
    "tags": "pt calculadora aposentadoria calculadora de aposentadoria math tools pt"
  },
  {
    "name": "Calculadora de TMB (BMR)",
    "path": "/pt/calculadora-bmr",
    "category": "Health",
    "lang": "pt",
    "tags": "pt calculadora bmr calculadora de tmb bmr health pt"
  },
  {
    "name": "Calculadora de Cartão de Ponto",
    "path": "/pt/calculadora-cartao-ponto",
    "category": "Math & Tools",
    "lang": "pt",
    "tags": "pt calculadora cartao ponto calculadora de cartão de ponto math tools pt"
  },
  {
    "name": "Calculadora Científica Online",
    "path": "/pt/calculadora-cientifica",
    "category": "Math & Tools",
    "lang": "pt",
    "tags": "pt calculadora cientifica calculadora científica online math tools pt"
  },
  {
    "name": "Calculadora de Círculo",
    "path": "/pt/calculadora-circulo",
    "category": "Math & Tools",
    "lang": "pt",
    "tags": "pt calculadora circulo calculadora de círculo math tools pt"
  },
  {
    "name": "Calculadora de Concreto",
    "path": "/pt/calculadora-concreto",
    "category": "Construction",
    "lang": "pt",
    "tags": "pt calculadora concreto calculadora de concreto construction pt"
  },
  {
    "name": "Calculadora de Consumo de Água",
    "path": "/pt/calculadora-consumo-agua",
    "category": "Math & Tools",
    "lang": "pt",
    "tags": "pt calculadora consumo agua calculadora de consumo de água math tools pt"
  },
  {
    "name": "Calculadora de Déficit Calórico",
    "path": "/pt/calculadora-deficit-calorico",
    "category": "Math & Tools",
    "lang": "pt",
    "tags": "pt calculadora deficit calorico calculadora de déficit calórico math tools pt"
  },
  {
    "name": "Calculadora de Depreciação de Veículo",
    "path": "/pt/calculadora-depreciacao-veiculo",
    "category": "Math & Tools",
    "lang": "pt",
    "tags": "pt calculadora depreciacao veiculo calculadora de depreciação de veículo math tools pt"
  },
  {
    "name": "Calculadora de Desconto e Preço Promocional",
    "path": "/pt/calculadora-desconto",
    "category": "Math & Tools",
    "lang": "pt",
    "tags": "pt calculadora desconto calculadora de desconto e preço promocional math tools pt"
  },
  {
    "name": "Calculadora de Desvio Padrão",
    "path": "/pt/calculadora-desvio-padrao",
    "category": "Math & Tools",
    "lang": "pt",
    "tags": "pt calculadora desvio padrao calculadora de desvio padrão math tools pt"
  },
  {
    "name": "Calculadora de Dias Entre Datas",
    "path": "/pt/calculadora-dias-entre-datas",
    "category": "Math & Tools",
    "lang": "pt",
    "tags": "pt calculadora dias entre datas calculadora de dias entre datas math tools pt"
  },
  {
    "name": "Calculadora de Empréstimo",
    "path": "/pt/calculadora-emprestimo",
    "category": "Math & Tools",
    "lang": "pt",
    "tags": "pt calculadora emprestimo calculadora de empréstimo math tools pt"
  },
  {
    "name": "Calculadora de Entrada de Imóvel",
    "path": "/pt/calculadora-entrada-imovel",
    "category": "Math & Tools",
    "lang": "pt",
    "tags": "pt calculadora entrada imovel calculadora de entrada de imóvel math tools pt"
  },
  {
    "name": "Calculadora de Fatores",
    "path": "/pt/calculadora-fatores",
    "category": "Math & Tools",
    "lang": "pt",
    "tags": "pt calculadora fatores calculadora de fatores math tools pt"
  },
  {
    "name": "Calculadora de Financiamento de Veículos",
    "path": "/pt/calculadora-financiamento-veiculos",
    "category": "Finance",
    "lang": "pt",
    "tags": "pt calculadora financiamento veiculos calculadora de financiamento de veículos finance pt"
  },
  {
    "name": "Calculadora de Fórmula Quadrática (Bhaskara)",
    "path": "/pt/calculadora-formula-quadratica",
    "category": "Math & Tools",
    "lang": "pt",
    "tags": "pt calculadora formula quadratica calculadora de fórmula quadrática bhaskara math tools pt"
  },
  {
    "name": "Calculadora de Frações",
    "path": "/pt/calculadora-fracoes",
    "category": "Math & Tools",
    "lang": "pt",
    "tags": "pt calculadora fracoes calculadora de frações math tools pt"
  },
  {
    "name": "Calculadora de Gorjeta",
    "path": "/pt/calculadora-gorjeta",
    "category": "Math & Tools",
    "lang": "pt",
    "tags": "pt calculadora gorjeta calculadora de gorjeta math tools pt"
  },
  {
    "name": "Calculadora de Gravidez",
    "path": "/pt/calculadora-gravidez",
    "category": "Math & Tools",
    "lang": "pt",
    "tags": "pt calculadora gravidez calculadora de gravidez math tools pt"
  },
  {
    "name": "Calculadora de Hipoteca: Parcela Mensal e Amortização",
    "path": "/pt/calculadora-hipoteca",
    "category": "Finance",
    "lang": "pt",
    "tags": "pt calculadora hipoteca calculadora de hipoteca parcela mensal e amortização finance pt"
  },
  {
    "name": "Calculadora de Idade: Idade Cronológica Exata e Datas",
    "path": "/pt/calculadora-idade",
    "category": "Math & Tools",
    "lang": "pt",
    "tags": "pt calculadora idade calculadora de idade idade cronológica exata e datas math tools pt"
  },
  {
    "name": "Calculadora de Impostos sobre Vendas",
    "path": "/pt/calculadora-impostos-vendas",
    "category": "Math & Tools",
    "lang": "pt",
    "tags": "pt calculadora impostos vendas calculadora de impostos sobre vendas math tools pt"
  },
  {
    "name": "Calculadora de Inclinação da Reta",
    "path": "/pt/calculadora-inclinacao-reta",
    "category": "Math & Tools",
    "lang": "pt",
    "tags": "pt calculadora inclinacao reta calculadora de inclinação da reta math tools pt"
  },
  {
    "name": "Calculadora de Inflação",
    "path": "/pt/calculadora-inflacao",
    "category": "Math & Tools",
    "lang": "pt",
    "tags": "pt calculadora inflacao calculadora de inflação math tools pt"
  },
  {
    "name": "Calculadora de Investimentos",
    "path": "/pt/calculadora-investimento",
    "category": "Finance",
    "lang": "pt",
    "tags": "pt calculadora investimento calculadora de investimentos finance pt"
  },
  {
    "name": "Calculadora de Juros Compostos: Projeção de Investimentos",
    "path": "/pt/calculadora-juros-compostos",
    "category": "Math & Tools",
    "lang": "pt",
    "tags": "pt calculadora juros compostos calculadora de juros compostos projeção de investimentos math tools pt"
  },
  {
    "name": "Calculadora de Juros Simples",
    "path": "/pt/calculadora-juros-simples",
    "category": "Math & Tools",
    "lang": "pt",
    "tags": "pt calculadora juros simples calculadora de juros simples math tools pt"
  },
  {
    "name": "Calculadora de Macros",
    "path": "/pt/calculadora-macros",
    "category": "Health",
    "lang": "pt",
    "tags": "pt calculadora macros calculadora de macros health pt"
  },
  {
    "name": "Calculadora de Margem de Lucro",
    "path": "/pt/calculadora-margem-lucro",
    "category": "Math & Tools",
    "lang": "pt",
    "tags": "pt calculadora margem lucro calculadora de margem de lucro math tools pt"
  },
  {
    "name": "Calculadora de Margem e Markup",
    "path": "/pt/calculadora-margem-markup",
    "category": "Math & Tools",
    "lang": "pt",
    "tags": "pt calculadora margem markup calculadora de margem e markup math tools pt"
  },
  {
    "name": "Calculadora de MDC e MMC",
    "path": "/pt/calculadora-mdc-mmc",
    "category": "Math & Tools",
    "lang": "pt",
    "tags": "pt calculadora mdc mmc calculadora de mdc e mmc math tools pt"
  },
  {
    "name": "Calculadora de Média GPA",
    "path": "/pt/calculadora-media-gpa",
    "category": "Math & Tools",
    "lang": "pt",
    "tags": "pt calculadora media gpa calculadora de média gpa math tools pt"
  },
  {
    "name": "Calculadora de Meta de Poupança",
    "path": "/pt/calculadora-meta-poupanca",
    "category": "Math & Tools",
    "lang": "pt",
    "tags": "pt calculadora meta poupanca calculadora de meta de poupança math tools pt"
  },
  {
    "name": "Calculadora de Metros Quadrados",
    "path": "/pt/calculadora-metros-quadrados",
    "category": "Math & Tools",
    "lang": "pt",
    "tags": "pt calculadora metros quadrados calculadora de metros quadrados math tools pt"
  },
  {
    "name": "Calculadora de Notas",
    "path": "/pt/calculadora-notas",
    "category": "Math & Tools",
    "lang": "pt",
    "tags": "pt calculadora notas calculadora de notas math tools pt"
  },
  {
    "name": "Calculadora de Ovulação",
    "path": "/pt/calculadora-ovulacao",
    "category": "Math & Tools",
    "lang": "pt",
    "tags": "pt calculadora ovulacao calculadora de ovulação math tools pt"
  },
  {
    "name": "Calculadora de Patrimônio Líquido",
    "path": "/pt/calculadora-patrimonio-liquido",
    "category": "Math & Tools",
    "lang": "pt",
    "tags": "pt calculadora patrimonio liquido calculadora de patrim nio líquido math tools pt"
  },
  {
    "name": "Calculadora de Peso Ideal",
    "path": "/pt/calculadora-peso-ideal",
    "category": "Math & Tools",
    "lang": "pt",
    "tags": "pt calculadora peso ideal calculadora de peso ideal math tools pt"
  },
  {
    "name": "Calculadora de Gordura Corporal",
    "path": "/pt/calculadora-porcentagem-gordura-corporal",
    "category": "Math & Tools",
    "lang": "pt",
    "tags": "pt calculadora porcentagem gordura corporal calculadora de gordura corporal math tools pt"
  },
  {
    "name": "Calculadora de Porcentagem: Cálculos e Fórmulas Online",
    "path": "/pt/calculadora-porcentagem",
    "category": "Math & Tools",
    "lang": "pt",
    "tags": "pt calculadora porcentagem calculadora de porcentagem cálculos e fórmulas online math tools pt"
  },
  {
    "name": "Calculadora de Probabilidade",
    "path": "/pt/calculadora-probabilidade",
    "category": "Math & Tools",
    "lang": "pt",
    "tags": "pt calculadora probabilidade calculadora de probabilidade math tools pt"
  },
  {
    "name": "Calculadora de Proporção e Razão",
    "path": "/pt/calculadora-proporcao",
    "category": "Math & Tools",
    "lang": "pt",
    "tags": "pt calculadora proporcao calculadora de proporção e razão math tools pt"
  },
  {
    "name": "Calculadora de Quitação de Dívidas (Bola de Neve & Avalanche)",
    "path": "/pt/calculadora-quitacao-dividas",
    "category": "Math & Tools",
    "lang": "pt",
    "tags": "pt calculadora quitacao dividas calculadora de quitação de dívidas bola de neve avalanche math tools pt"
  },
  {
    "name": "Calculadora de Quitação de Empréstimo",
    "path": "/pt/calculadora-quitacao-emprestimo",
    "category": "Math & Tools",
    "lang": "pt",
    "tags": "pt calculadora quitacao emprestimo calculadora de quitação de empréstimo math tools pt"
  },
  {
    "name": "Calculadora de Refinanciamento",
    "path": "/pt/calculadora-refinanciamento",
    "category": "Finance",
    "lang": "pt",
    "tags": "pt calculadora refinanciamento calculadora de refinanciamento finance pt"
  },
  {
    "name": "Calculadora de Ritmo de Corrida (Pace)",
    "path": "/pt/calculadora-ritmo",
    "category": "Math & Tools",
    "lang": "pt",
    "tags": "pt calculadora ritmo calculadora de ritmo de corrida pace math tools pt"
  },
  {
    "name": "Calculadora de ROI (Retorno sobre Investimento)",
    "path": "/pt/calculadora-roi",
    "category": "Finance",
    "lang": "pt",
    "tags": "pt calculadora roi calculadora de roi retorno sobre investimento finance pt"
  },
  {
    "name": "Calculadora Roth IRA",
    "path": "/pt/calculadora-roth-ira",
    "category": "Math & Tools",
    "lang": "pt",
    "tags": "pt calculadora roth ira calculadora roth ira math tools pt"
  },
  {
    "name": "Calculadora de Salário por Hora",
    "path": "/pt/calculadora-salario-por-hora",
    "category": "Finance",
    "lang": "pt",
    "tags": "pt calculadora salario por hora calculadora de salário por hora finance pt"
  },
  {
    "name": "Calculadora de Salário UK: Salário Líquido e Impostos 2026",
    "path": "/pt/calculadora-salario-uk",
    "category": "Finance",
    "lang": "pt",
    "tags": "pt calculadora salario uk calculadora de salário uk salário líquido e impostos 2026 finance pt"
  },
  {
    "name": "Calculadora de Sono",
    "path": "/pt/calculadora-sono",
    "category": "Math & Tools",
    "lang": "pt",
    "tags": "pt calculadora sono calculadora de sono math tools pt"
  },
  {
    "name": "Calculadora de Sub-rede IPv4",
    "path": "/pt/calculadora-sub-rede",
    "category": "Math & Tools",
    "lang": "pt",
    "tags": "pt calculadora sub rede calculadora de sub rede ipv4 math tools pt"
  },
  {
    "name": "Calculadora de Gasto Calórico Diário (TDEE)",
    "path": "/pt/calculadora-tdee",
    "category": "Health",
    "lang": "pt",
    "tags": "pt calculadora tdee calculadora de gasto calórico diário tdee health pt"
  },
  {
    "name": "Calculadora de Tempo e Horas",
    "path": "/pt/calculadora-tempo",
    "category": "Math & Tools",
    "lang": "pt",
    "tags": "pt calculadora tempo calculadora de tempo e horas math tools pt"
  },
  {
    "name": "Calculadora do Teorema de Pitágoras",
    "path": "/pt/calculadora-teorema-pitagoras",
    "category": "Math & Tools",
    "lang": "pt",
    "tags": "pt calculadora teorema pitagoras calculadora do teorema de pitágoras math tools pt"
  },
  {
    "name": "Calculadora de Triângulos",
    "path": "/pt/calculadora-triangulos",
    "category": "Converters",
    "lang": "pt",
    "tags": "pt calculadora triangulos calculadora de tri ngulos converters pt"
  },
  {
    "name": "Calculadora de Volume (Formas 3D)",
    "path": "/pt/calculadora-volume",
    "category": "Math & Tools",
    "lang": "pt",
    "tags": "pt calculadora volume calculadora de volume formas 3d math tools pt"
  },
  {
    "name": "Conversor de Ângulos",
    "path": "/pt/conversor-angulos",
    "category": "Converters",
    "lang": "pt",
    "tags": "pt conversor angulos conversor de ngulos converters pt"
  },
  {
    "name": "Conversor de Base Numérica",
    "path": "/pt/conversor-base-numerica",
    "category": "Converters",
    "lang": "pt",
    "tags": "pt conversor base numerica conversor de base numérica converters pt"
  },
  {
    "name": "Conversor de Consumo de Combustível",
    "path": "/pt/conversor-consumo-combustivel",
    "category": "Converters",
    "lang": "pt",
    "tags": "pt conversor consumo combustivel conversor de consumo de combustível converters pt"
  },
  {
    "name": "Conversor de Cores (HEX / RGB / HSL)",
    "path": "/pt/conversor-cores",
    "category": "Converters",
    "lang": "pt",
    "tags": "pt conversor cores conversor de cores hex rgb hsl converters pt"
  },
  {
    "name": "Conversor de Energia",
    "path": "/pt/conversor-energia",
    "category": "Converters",
    "lang": "pt",
    "tags": "pt conversor energia conversor de energia converters pt"
  },
  {
    "name": "Conversor de Frequência",
    "path": "/pt/conversor-frequencia",
    "category": "Converters",
    "lang": "pt",
    "tags": "pt conversor frequencia conversor de frequ ncia converters pt"
  },
  {
    "name": "Conversor de Números Romanos",
    "path": "/pt/conversor-numeros-romanos",
    "category": "Converters",
    "lang": "pt",
    "tags": "pt conversor numeros romanos conversor de números romanos converters pt"
  },
  {
    "name": "Conversor de Texto / ASCII para Binário e Hex",
    "path": "/pt/conversor-texto-binario",
    "category": "Converters",
    "lang": "pt",
    "tags": "pt conversor texto binario conversor de texto ascii para binário e hex converters pt"
  },
  {
    "name": "Conversor de Torque",
    "path": "/pt/conversor-torque",
    "category": "Converters",
    "lang": "pt",
    "tags": "pt conversor torque conversor de torque converters pt"
  },
  {
    "name": "Conversor de Moedas: Calculadora de Câmbio e Cotações",
    "path": "/pt/currency",
    "category": "Converters",
    "lang": "pt",
    "tags": "pt currency conversor de moedas calculadora de c mbio e cotações converters pt"
  },
  {
    "name": "Conversor de Ficheiros e Mídia: Utilitários no Navegador",
    "path": "/pt/file-media",
    "category": "Converters",
    "lang": "pt",
    "tags": "pt file media conversor de ficheiros e mídia utilitários no navegador converters pt"
  },
  {
    "name": "Conversor de Comprimento: Distâncias Métricas e Imperiais",
    "path": "/pt/length",
    "category": "Converters",
    "lang": "pt",
    "tags": "pt length conversor de comprimento dist ncias métricas e imperiais converters pt"
  },
  {
    "name": "Conversor de Pressão",
    "path": "/pt/pressure",
    "category": "Converters",
    "lang": "pt",
    "tags": "pt pressure conversor de pressão converters pt"
  },
  {
    "name": "Conversor de Velocidade: Rapidez e Limites de Trânsito",
    "path": "/pt/speed",
    "category": "Converters",
    "lang": "pt",
    "tags": "pt speed conversor de velocidade rapidez e limites de tr nsito converters pt"
  },
  {
    "name": "Conversor de Temperatura: Escalas Celsius, Fahrenheit e Kelvin",
    "path": "/pt/temperature",
    "category": "Converters",
    "lang": "pt",
    "tags": "pt temperature conversor de temperatura escalas celsius fahrenheit e kelvin converters pt"
  },
  {
    "name": "Conversor de Tempo e Duração: Horas, Dias e Semanas",
    "path": "/pt/time-duration",
    "category": "Converters",
    "lang": "pt",
    "tags": "pt time duration conversor de tempo e duração horas dias e semanas converters pt"
  },
  {
    "name": "Conversor de Fuso Horário: Relógio Mundial e Planeador",
    "path": "/pt/time-zone",
    "category": "Converters",
    "lang": "pt",
    "tags": "pt time zone conversor de fuso horário relógio mundial e planeador converters pt"
  },
  {
    "name": "Conversor de Unidades Indianas (Terras, Números e Ouro)",
    "path": "/pt/unidades-indianas",
    "category": "Converters",
    "lang": "pt",
    "tags": "pt unidades indianas conversor de unidades indianas terras números e ouro converters pt"
  },
  {
    "name": "Conversor de Volume e Capacidade: Líquidos e Culinária",
    "path": "/pt/volume-capacity",
    "category": "Converters",
    "lang": "pt",
    "tags": "pt volume capacity conversor de volume e capacidade líquidos e culinária converters pt"
  },
  {
    "name": "Conversor de Peso e Massa: Quilogramas, Libras e Stone",
    "path": "/pt/weight-mass",
    "category": "Converters",
    "lang": "pt",
    "tags": "pt weight mass conversor de peso e massa quilogramas libras e stone converters pt"
  }
];

  function initOmniSearch() {
    let modal = document.getElementById('oc-search-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'oc-search-modal';
      modal.className = 'oc-search-modal-backdrop';
      modal.setAttribute('role', 'dialog');
      modal.setAttribute('aria-modal', 'true');
      modal.setAttribute('aria-label', 'OmniSearch');
      modal.innerHTML = `
        <div class="oc-search-modal-panel">
          <div class="oc-search-input-wrap">
            <svg class="oc-search-icon-pos" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="11" cy="11" r="8"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
            <input type="text" id="oc-modal-search-input" class="oc-search-input" placeholder="Search calculators, converters, formulas..." autocomplete="off">
          </div>
          <div id="oc-modal-results" class="oc-search-results-list" role="listbox"></div>
          <div class="oc-search-footer">
            <span>Use <strong>&uarr; &darr;</strong> to navigate, <strong>Enter</strong> to select</span>
            <span><strong>Esc</strong> to close</span>
          </div>
        </div>
      `;
      document.body.appendChild(modal);
    }

    const input = document.getElementById('oc-modal-search-input');
    const resultsContainer = document.getElementById('oc-modal-results');
    let selectedIndex = -1;
    let currentResults = [];

    function openModal() {
      modal.classList.add('is-open');
      input.value = '';
      selectedIndex = -1;
      renderResults('');
      setTimeout(() => input.focus(), 50);
    }

    function closeModal() {
      modal.classList.remove('is-open');
    }

    function renderResults(query) {
      const q = query.trim().toLowerCase();
      if (!q) {
        currentResults = searchIndex.slice(0, 8);
      } else {
        currentResults = searchIndex.filter(item => {
          return item.name.toLowerCase().includes(q) ||
                 item.category.toLowerCase().includes(q) ||
                 item.tags.toLowerCase().includes(q);
        }).slice(0, 10);
      }

      if (currentResults.length === 0) {
        resultsContainer.innerHTML = '<div style="padding:1.5rem; text-align:center; color:#64748b; font-size:0.875rem;">No tools found matching your query.</div>';
        return;
      }

      resultsContainer.innerHTML = currentResults.map((item, idx) => `
        <a href="${item.path}" class="oc-search-result-item ${idx === selectedIndex ? 'is-selected' : ''}" data-idx="${idx}">
          <span style="font-weight:600;">${item.name}</span>
          <span class="oc-search-category-badge">${item.category}</span>
        </a>
      `).join('');
    }

    // Event Listeners for triggers
    document.querySelectorAll('.oc-search-trigger').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        openModal();
      });
    });

    // Close on backdrop click
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });

    // Keyboard shortcut Ctrl+K / Cmd+K and Esc
    window.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (modal.classList.contains('is-open')) closeModal();
        else openModal();
      } else if (e.key === 'Escape' && modal.classList.contains('is-open')) {
        closeModal();
      }
    });

    // Search input handler
    input.addEventListener('input', (e) => {
      selectedIndex = -1;
      renderResults(e.target.value);
    });

    // Arrow keys & Enter in search
    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (currentResults.length > 0) {
          selectedIndex = (selectedIndex + 1) % currentResults.length;
          updateSelected();
        }
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (currentResults.length > 0) {
          selectedIndex = (selectedIndex - 1 + currentResults.length) % currentResults.length;
          updateSelected();
        }
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (selectedIndex >= 0 && currentResults[selectedIndex]) {
          window.location.href = currentResults[selectedIndex].path;
        } else if (currentResults.length > 0) {
          window.location.href = currentResults[0].path;
        }
      }
    });

    function updateSelected() {
      const items = resultsContainer.querySelectorAll('.oc-search-result-item');
      items.forEach((item, idx) => {
        item.classList.toggle('is-selected', idx === selectedIndex);
        if (idx === selectedIndex) {
          item.scrollIntoView({ block: 'nearest' });
        }
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initOmniSearch);
  } else {
    initOmniSearch();
  }
})();


/* ==========================================================================
   OC2-GLOBAL-SEVEN-ISSUE-ARCHITECTURE-REMEDIATION-01
   Global Language Switcher (EN / ES / DE / PT) — Desktop + Mobile
   Uses authoritative <link rel="alternate" hreflang="..."> with safe fallback
   ========================================================================== */
(function initGlobalLanguageSwitcher() {
  const LANGS = [
    { code: 'en', label: 'English', short: 'EN', fallback: '/' },
    { code: 'es', label: 'Español', short: 'ES', fallback: '/es/' },
    { code: 'de', label: 'Deutsch', short: 'DE', fallback: '/de/' },
    { code: 'pt', label: 'Português', short: 'PT', fallback: '/pt/' }
  ];

  function detectCurrentLang() {
    const p = (window.location.pathname || '/').toLowerCase();
    if (p === '/es' || p.startsWith('/es/')) return 'es';
    if (p === '/de' || p.startsWith('/de/')) return 'de';
    if (p === '/pt' || p.startsWith('/pt/')) return 'pt';
    const htmlLang = (document.documentElement.getAttribute('lang') || 'en').toLowerCase();
    if (htmlLang.startsWith('es')) return 'es';
    if (htmlLang.startsWith('de')) return 'de';
    if (htmlLang.startsWith('pt')) return 'pt';
    return 'en';
  }

  function resolveLocaleRoutes() {
    const map = { en: '/', es: '/es/', de: '/de/', pt: '/pt/' };
    const links = document.querySelectorAll('head link[rel="alternate"][hreflang]');
    links.forEach(link => {
      const hl = (link.getAttribute('hreflang') || '').toLowerCase();
      const href = link.getAttribute('href');
      if (!href) return;
      try {
        const u = new URL(href, window.location.origin);
        const pathOnly = u.pathname || '/';
        if (hl === 'en' || hl.startsWith('en-')) map.en = pathOnly;
        else if (hl === 'es' || hl.startsWith('es-')) map.es = pathOnly;
        else if (hl === 'de' || hl.startsWith('de-')) map.de = pathOnly;
        else if (hl === 'pt' || hl.startsWith('pt-')) map.pt = pathOnly;
      } catch (_) {}
    });
    return map;
  }

  function mount() {
    if (document.querySelector('.oc-lang-switcher')) return;
    const current = detectCurrentLang();
    const routes = resolveLocaleRoutes();
    const curObj = LANGS.find(l => l.code === current) || LANGS[0];

    // 1. Desktop top-right header dropdown
    const header = document.querySelector('header.oc-header');
    if (header) {
      const container = header.querySelector('.oc-header-inner, .oc-nav-actions, .oc-header-right') || header;
      const wrap = document.createElement('div');
      wrap.className = 'oc-lang-switcher';

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'oc-lang-btn';
      btn.setAttribute('aria-haspopup', 'menu');
      btn.setAttribute('aria-expanded', 'false');
      btn.setAttribute('aria-label', 'Switch language');
      btn.innerHTML = `<span>${curObj.short}</span><span aria-hidden="true">&#9662;</span>`;

      const menu = document.createElement('div');
      menu.className = 'oc-lang-menu';
      menu.setAttribute('role', 'menu');

      LANGS.forEach(l => {
        const a = document.createElement('a');
        a.className = 'oc-lang-option';
        a.setAttribute('role', 'menuitem');
        a.href = routes[l.code] || l.fallback;
        a.textContent = `${l.label} (${l.short})`;
        if (l.code === current) a.setAttribute('aria-current', 'true');
        menu.appendChild(a);
      });

      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const open = menu.classList.toggle('is-open');
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      });

      document.addEventListener('click', () => {
        menu.classList.remove('is-open');
        btn.setAttribute('aria-expanded', 'false');
      });

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          menu.classList.remove('is-open');
          btn.setAttribute('aria-expanded', 'false');
        }
      });

      wrap.appendChild(btn);
      wrap.appendChild(menu);
      container.appendChild(wrap);
    }

    // 2. Mobile navigation drawer switcher
    const mobDrawer = document.querySelector('.oc-mobile-nav-drawer, .oc-mobile-nav-list');
    if (mobDrawer && !mobDrawer.querySelector('.oc-mobile-lang-switcher')) {
      const mobWrap = document.createElement('div');
      mobWrap.className = 'oc-mobile-lang-switcher';
      mobWrap.setAttribute('aria-label', 'Language switcher');
      LANGS.forEach(l => {
        const a = document.createElement('a');
        a.className = 'oc-mobile-lang-link';
        a.href = routes[l.code] || l.fallback;
        a.textContent = `${l.short} · ${l.label}`;
        if (l.code === current) a.setAttribute('aria-current', 'true');
        mobWrap.appendChild(a);
      });
      mobDrawer.appendChild(mobWrap);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount);
  } else {
    mount();
  }
})();


/* Global FAQ Accordion Toggle Handler (works on all 806 pages) */
document.addEventListener('click', function(e) {
  const btn = e.target.closest('.oc-faq-question');
  if (!btn) return;
  const item = btn.closest('.oc-faq-item');
  if (item) item.classList.toggle('is-open');
});
