<a href="https://datonefeed.github.io/repolly/">
  <picture>
    <source type="image/avif" srcset="https://raw.githubusercontent.com/datonefeed/repolly/main/site/film.avif">
    <img src="https://raw.githubusercontent.com/datonefeed/repolly/main/site/film.webp" width="100%" alt="Mỗi con chim là một trong 60.299 hàm của VS Code đã được chạy. repolly hỏi tất cả cùng một bộ câu hỏi, và 1.011 hàm bay chung đàn vì luôn trả lời giống nhau.">
  </picture>
</a>

<h1 align="center">repolly</h1>

<p align="center">
  <b>Hàm này có rồi.</b><br>
  repolly tìm hàm trùng lặp trong repo JavaScript và TypeScript bằng cách chạy thật.<br>
  Nó hỏi mọi hàm cùng một bộ câu hỏi rồi so câu trả lời.
</p>

<p align="center">
  <a href="https://datonefeed.github.io/repolly/"><b>Bay qua VS Code</b></a> ·
  <a href="#dùng-với-claude-code-và-các-agent-khác">Dùng với Claude Code</a> ·
  <a href="#chắc-đến-đâu">Chắc đến đâu?</a> ·
  <a href="README.md">English</a>
</p>

```
npx repolly
```

Không cần cấu hình, không cần tài khoản, không gọi AI. Code của bạn không rời khỏi máy. Chạy xong, nó mở ra bầu trời của riêng bạn: mỗi con chim là một hàm, những con bay chung đàn là những hàm làm cùng một việc. Cần Node 22.13 trở lên. Nếu npm báo `EBADDEVENGINES` thì repo của bạn đòi một trình quản lý gói khác: `npx --prefix ~/ repolly`.

## Nó tìm thấy gì trong những dự án bạn biết

<p align="center">
  <a href="https://datonefeed.github.io/repolly/#vscode"><img src="https://raw.githubusercontent.com/datonefeed/repolly/main/site/pictures/vscode.webp" width="32.6%" alt="VS Code: 1.011 trong 60.299 hàm đã có sẵn"></a>
  <a href="https://datonefeed.github.io/repolly/#n8n"><img src="https://raw.githubusercontent.com/datonefeed/repolly/main/site/pictures/n8n.webp" width="32.6%" alt="n8n: 981 trong 33.101 hàm đã có sẵn"></a>
  <a href="https://datonefeed.github.io/repolly/#mermaid"><img src="https://raw.githubusercontent.com/datonefeed/repolly/main/site/pictures/mermaid.webp" width="32.6%" alt="Mermaid: 406 trong 14.028 hàm đã có sẵn"></a>
  <a href="https://datonefeed.github.io/repolly/#cline"><img src="https://raw.githubusercontent.com/datonefeed/repolly/main/site/pictures/cline.webp" width="32.6%" alt="Cline: 323 trong 6.652 hàm đã có sẵn"></a>
  <a href="https://datonefeed.github.io/repolly/#supabase"><img src="https://raw.githubusercontent.com/datonefeed/repolly/main/site/pictures/supabase.webp" width="32.6%" alt="Supabase: 109 trong 3.698 hàm đã có sẵn"></a>
  <a href="https://datonefeed.github.io/repolly/#storybook"><img src="https://raw.githubusercontent.com/datonefeed/repolly/main/site/pictures/storybook.webp" width="32.6%" alt="Storybook: 141 trong 4.502 hàm đã có sẵn"></a>
  <a href="https://datonefeed.github.io/repolly/#strapi"><img src="https://raw.githubusercontent.com/datonefeed/repolly/main/site/pictures/strapi.webp" width="32.6%" alt="Strapi: 116 trong 2.710 hàm đã có sẵn"></a>
  <a href="https://datonefeed.github.io/repolly/#next.js"><img src="https://raw.githubusercontent.com/datonefeed/repolly/main/site/pictures/next.js.webp" width="32.6%" alt="Next.js: 72 trong 3.484 hàm đã có sẵn"></a>
  <a href="https://datonefeed.github.io/repolly/#ai"><img src="https://raw.githubusercontent.com/datonefeed/repolly/main/site/pictures/ai.webp" width="32.6%" alt="Vercel AI SDK: 193 trong 4.975 hàm đã có sẵn"></a>
  <a href="https://datonefeed.github.io/repolly/#twenty"><img src="https://raw.githubusercontent.com/datonefeed/repolly/main/site/pictures/twenty.webp" width="32.6%" alt="Twenty: 327 trong 9.920 hàm đã có sẵn"></a>
  <a href="https://datonefeed.github.io/repolly/#excalidraw"><img src="https://raw.githubusercontent.com/datonefeed/repolly/main/site/pictures/excalidraw.webp" width="32.6%" alt="Excalidraw: 19 trong 1.585 hàm đã có sẵn"></a>
  <a href="https://datonefeed.github.io/repolly/#astro"><img src="https://raw.githubusercontent.com/datonefeed/repolly/main/site/pictures/astro.webp" width="32.6%" alt="Astro: 46 trong 1.698 hàm đã có sẵn"></a>
</p>

Đây đều là những dự án tốt. Repo nào có từ hai người viết, hoặc hai agent viết, cũng sẽ như vậy. Tính cả 30 dự án chúng tôi đo, 7.115 trong 246.656 hàm là thứ đã có sẵn. [Bay qua từng dự án](https://datonefeed.github.io/repolly/)

## Nó làm gì cho bạn

### Trong repo có gì bị viết hai lần?

<img src="https://raw.githubusercontent.com/datonefeed/repolly/main/site/pictures/copies.webp" width="100%" alt="56 hàm trong VS Code luôn trả lời giống nhau. Chúng mang 12 cái tên, và 4.066 câu hỏi không phân biệt được chúng.">

Viết khác nhau hay đặt tên khác nhau đều không sao, vì nó so câu trả lời chứ không so chữ. Nó hỏi cả hàm thường, hàm trong class, hàm trong object và hàm nằm trong hàm khác. Lần đầu mất một hai phút với dự án cỡ vừa, và lâu hơn với dự án rất lớn: VS Code có 100.000 hàm, mất 42 phút trên máy 4 nhân. Các lệnh khác dùng lại kết quả đó và chỉ hỏi phần vừa đổi.

### Các bản chép còn giống nhau không?

<img src="https://raw.githubusercontent.com/datonefeed/repolly/main/site/pictures/disagree.webp" width="100%" alt="isObject([]) trả lời false ở 59 chỗ và true ở 19 chỗ trong VS Code.">

Đây là phần nên xem đầu tiên. Ai đó đã sửa một bản mà không biết còn những bản khác. Trong VS Code:

| Hỏi câu này | nó trả lời | nhưng ở chỗ khác |
|---|---|---|
| `isObject([])` | `false` ở 59 chỗ | `true` ở 19 chỗ |
| `isAbortError({ code: "ABORT_ERR" })` | `false` ở 3 chỗ | `true` ở 1 chỗ |
| `isTokenCount(1.5)` | `false` ở 7 chỗ | `true` ở 5 chỗ |
| `isLoopbackHost("::1")` | `true` ở 1 chỗ | `false` ở 1 chỗ |
| `base64Encode("Đà Nẵng")` | `"EOAgTrVuZw=="` ở 2 chỗ | `throws InvalidCharacterError` ở 1 chỗ |

Không phải chỗ nào cũng là lỗi. Chúng tôi đã đọc [200 chỗ như vậy trong 18 dự án](bench/review.md#versions-that-no-longer-agree): khoảng 1 trên 5 trông như lỗi thật, một nửa thì phải hỏi người hiểu dự án, còn lại là cố ý. Chỗ đáng ngờ nhất nằm trên cùng, chỗ hiếm khi là lỗi được để riêng ở cuối trang. Nếu hai bản viết giống hệt nhau từng chữ, trang sẽ chỉ ra hàm phụ hay bảng dữ liệu nào làm chúng khác nhau.

### Lần sửa này thật ra đổi những gì?

<img src="https://raw.githubusercontent.com/datonefeed/repolly/main/site/pictures/diff.webp" width="100%" alt="Một commit của AI SDK ghi là refactor: consolidate duplicate isRecord type guards. Sau commit đó, validateExtractionAnswers trả về undefined ở chỗ trước đây báo lỗi.">

```
npx repolly diff          # so với commit gần nhất
npx repolly diff main     # cả nhánh
```

`git diff` cho biết dòng nào đổi. Lệnh này cho biết câu trả lời nào đổi, kể cả ở những hàm bạn không đụng vào nhưng có dùng thứ bạn vừa sửa. Refactor đúng thì danh sách phải trống.

Commit trong hình là [có thật](https://github.com/vercel/ai/commit/958a7bf14): một bản chép vốn chặt hơn các bản kia, nó không coi `Error` là một record. Chúng tôi thử thêm trên 300 commit của sáu dự án, đều tự gọi là refactor, simplify, clean up hay tương tự. 63 commit có làm đổi câu trả lời.

### Có hàm nào làm việc này chưa?

<img src="https://raw.githubusercontent.com/datonefeed/repolly/main/site/pictures/find.webp" width="100%" alt="9 hàm trong VS Code đã biến Hello, World! thành hello-world.">

```
npx repolly find "Hello, World!" "hello-world"    # tìm bằng ví dụ, không tìm bằng tên
npx repolly check                                 # tôi có vừa viết lại thứ đã có không?
npx repolly same slugify src/new.ts:toSlug        # hai hàm này có làm cùng một việc không?
```

### Gộp giúp tôi luôn

```
npx repolly fix --dry-run      # làm thử, không ghi gì
npx repolly fix                # ghi vào file, không commit
npx repolly fix isValidEmail   # chỉ một hàm này
```

Đây là lời nó nói ở Supabase, nơi phép kiểm tra địa chỉ email được viết mười hai lần:

```
$ npx repolly fix isValidEmail --dry-run

  12 copies would go, and 44 lines with them. 13 files.

    12×  isValidEmail  now only in apps/www/lib/is-valid-email.ts

  Not one answer changed. 14,388 questions, once with the copies and once without them.
  12 functions that use them cannot be asked, so read those.
  TypeScript has nothing new to say about 13 files.
```

Nó giữ lại bản tốt nhất, thêm import vào chỗ các bản kia, và dọn những gì không còn ai dùng. Sau đó nó hỏi lại mọi hàm vừa đổi và mọi hàm có dùng chúng. Chỉ cần một câu trả lời khác đi là bản chép đó được để nguyên. Khi tất cả đều qua, nó mới ghi file.

Nó thà bỏ lại một bản chép còn hơn làm điều khiến bạn phải sửa lại. Trong 30 dự án, nó gộp được 1.040 trong 7.115 bản chép và bỏ được 6.022 dòng. Nó đã hỏi lại mười triệu câu, không câu trả lời nào đổi. Bản nào ở lại cũng có lý do, và nó nói rõ: cái tên mang nghĩa khác, file đó tự chạy gì đó khi có người import, một bên là server còn bên kia là trình duyệt, hoặc package này không phụ thuộc package kia.

Cố ý để hai bản? Ghi `// repolly-ignore: hai nhóm khác nhau giữ` ngay trên một hàm, từ đó nó không nhắc nữa.

## Dùng với Claude Code và các agent khác

Agent hay viết lại hàm đã có, vì nó không nhìn thấy cả repo. repolly nhắc nó.

```
/plugin install repolly --marketplace datonefeed/repolly
```

Claude sẽ có thêm một skill để hỏi `repolly find` trước khi viết hàm mới và chạy `repolly diff` sau khi refactor. Kèm theo là một hook chạy nền, chỉ lên tiếng khi Claude vừa viết lại một hàm đã có. Hook bắt đầu làm việc sau lần đầu bạn chạy repolly trong repo; nếu chưa ai chạy, nó nhắc đúng một lần. Lúc chưa dùng tới, cả hai chỉ tốn khoảng 70 token mỗi phiên.

Với Codex, Cursor và các agent đọc được skill: `npx skills add datonefeed/repolly`

## Chắc đến đâu?

Trả lời giống nhau là bằng chứng mạnh, không phải chứng minh. repolly chỉ gọi hai hàm là bản chép của nhau khi mọi phần code của chúng đã chạy, mọi phép kiểm tra trong đó đã trả lời cả có lẫn không, mọi dòng của mọi bảng tra đều đã được hỏi tới, không hàm nào nhớ gì từ lần gọi trước, và mọi câu trả lời đều đọc được. Thiếu một điều thì nó chỉ nói "có vẻ giống", và `repolly fix` không đụng vào.

Chúng tôi thử bắt lỗi nó bằng ba cách:

- **Hỏi thêm.** Mỗi đàn trong 30 dự án bị hỏi thêm 20.000 câu ngẫu nhiên. Với bản 0.1.0, 3 trong 3.146 đàn bị vỡ, đàn cuối cùng là vì [một lỗi có thêm thuộc tính tên `json`](https://github.com/datonefeed/repolly/issues/11). Với bản này, 1 trong 4.243 đàn bị vỡ, vì chữ số cuối của một độ dài cỡ tám nghìn tỷ.
- **Đọc code.** Chúng tôi đọc 961 đàn ở những dự án repolly chưa gặp bao giờ, đàn nào cũng có ít nhất hai cách viết. 21 đàn sai, tức 1 trên 46, và luôn ở trường hợp hiếm: một từ tiếng Hy Lạp, một gia đình emoji, một số có 33 chữ số. Mỗi lỗi giờ là một bài test. Khi thêm hàm trong class, chúng tôi đọc thêm 719 đàn: 22 đàn sai và đã sửa.
- **Gài bẫy.** Chúng tôi viết 1.264 cặp hàm trông như bản sao mà không phải: một token còn hạn thêm nửa phút, lấy cookie đầu tiên hay cookie cuối cùng khi trùng tên. Bản này không sập bẫy nào, dù có ghi kiểu dữ liệu hay không, và [chúng tôi đang chờ bẫy của bạn](bench/traps/README.md).

[Chi tiết từng lỗi](bench/review.md)

Hãy đọc code trước khi gộp hai hàm. Có khi hôm nay chúng chỉ tình cờ giống nhau.

## Có an toàn không?

Nó chạy code trong repo của bạn nên code đó bị khoá lại: một tiến trình riêng, không ghi được file, không mở được chương trình khác, không đọc được phần còn lại của ổ đĩa. Trên Linux, và trên mọi hệ điều hành từ Node 25, tiến trình đó cũng không có mạng. Đồng hồ, số ngẫu nhiên, hệ thống file, trình duyệt và `process.exit` đều được thay thế. Chi tiết ở [SECURITY.md](SECURITY.md). Dù vậy, đừng chạy nó trên một repo mà bạn không dám chạy test.

## Chưa làm được gì

Component React, và mọi thứ cần mạng, ổ đĩa hay màn hình. Trong 30 dự án trên, nó hỏi được một nửa số hàm: 246.656 trong 489.374. Lần chạy nào nó cũng nói đã bỏ qua bao nhiêu hàm và vì sao. Chưa có ngôn ngữ nào ngoài JavaScript và TypeScript.

## Chứng minh nó sai

Hai hàm bị repolly gọi là giống nhau trong khi không phải: đó là thứ quý nhất bạn có thể gửi. Chạy nó trên repo của bạn, đọc thử một đàn. Nếu tìm ra một câu hỏi làm hai hàm trong đàn trả lời khác nhau, hãy [mở issue](https://github.com/datonefeed/repolly/issues/new?template=wrong-flock.yml). Nó sẽ thành một bài test, từ đó mọi repo đều được hỏi câu ấy, và tên bạn có trong [danh sách](README.md#prove-it-wrong).

Hoặc [gài bẫy nó](bench/traps/README.md): viết hai hàm mà ai nhìn cũng tưởng giống nhau, nhưng không phải, rồi xem repolly có sập bẫy không. Hiện nó đã biết 1.300 cái bẫy.

Những lỗi chúng tôi tự tìm ra đều được [ghi lại](bench/review.md), từ chữ Hy Lạp tới emoji gia đình.

## Đóng góp

Có sẵn những [việc nhỏ](https://github.com/datonefeed/repolly/labels/good%20first%20issue) nói rõ sửa file nào và thế nào là xong. Phần còn lại ở [CONTRIBUTING.md](CONTRIBUTING.md). Và hãy khoe bầu trời của bạn ở [Show and tell](https://github.com/datonefeed/repolly/discussions/categories/show-and-tell).

MIT.
