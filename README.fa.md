<p align="center"><a href="https://mrzroot.github.io/parsieval/"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/mrz-banner-dark.svg"><img src=".github/assets/mrz-banner-light.svg" alt="parsieval (پارسی‌اِوَل): Persian & bilingual LLM eval" width="100%"></picture></a></p>

<div dir="rtl">

# parsieval · ارزیاب آفلاین کیفیت خروجی فارسیِ LLM

> **سنجش نیم‌فاصله (ZWNJ)، نشت «ي/ك» عربی، ایمنی Bidi، یکدستی ارقام و ساختار JSON بدون نیاز به مدل دیگر.**

</div>

```bash
pip install git+https://github.com/mrzroot/parsieval
parsieval score output.txt --strict --json
parsieval compare model_a.txt model_b.txt
```

<div dir="rtl">

- بدون وابستگی خارجی (پایتون ۳٫۹+)
- [دموی تعاملی آنلاین](https://mrzroot.github.io/parsieval/) · مجوز MIT

</div>
