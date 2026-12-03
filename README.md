# Julia QR Studio

Juliaのパッケージ、ドキュメント、イベントのURLから、ドット型と正方形型を2行×5列に並べた10種類のQRコードを同時に生成する非公式のWebツールです。URLの入力に合わせて全セルが更新されます。列の色を編集したり、各画像の直下にあるボタンから1200 × 1200 pxのPNGまたはベクター形式のSVGを保存したりできます。入力したURLはブラウザ内で処理し、ロゴも保存画像に埋め込みます。

| デザイン | 配色 | 中央のロゴ |
| --- | --- | --- |
| Monochrome | 黒 | 黒いJuliaワードマーク |
| Julia Colors | 青のコードに左上が緑、右上が紫、左下が赤のコーナー | なし |
| Julia Dots | Julia Colorsと同じ | Juliaの3つのドット |
| Julia Logo | Julia Colorsと同じ | Juliaのワードマーク |
| JuliaCon | Julia Colorsと同じ | JuliaConのワードマーク |

## ローカルで使う

クローンしたリポジトリのルートで次のコマンドを実行し、ブラウザで [localhost:3000](http://localhost:3000/) を開きます。

```sh
python3 -m http.server 3000
```

ビルドやパッケージのインストールは不要です。GitHub Pagesなどの静的ホスティングでは、このディレクトリをそのまま配信できます。

## 出典とライセンス

[GitHub:QR](https://ohno.github.io/github-qr/) のJulia版として、Shuhei Ohnoによる [qr-code-generator](https://github.com/ohno/qr-code-generator/tree/d019440) のHTML、CSS、JavaScriptをコピーして制作しました。元の5列・各列2段の構成、行ごとの形、列の色編集、PNG・SVGの個別保存を引き継いでいます。

[QR Code Styling](https://github.com/kozakdenys/qr-code-styling) は1.9.2に更新し、公開APIの `applyExtension` でプレビューと保存画像の両方にJuliaのコーナー色とロゴを適用します。元のライセンス文を [licenses](./licenses/) に収録しています。

- JuliaのドットとワードマークはStefan Karpinski作の [Julia Logo Graphics](https://github.com/JuliaLang/julia-logo-graphics) に由来します。白黒版は公式の単色素材を黒に変更しました。ロゴおよびその改変には [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) が適用されます。
- JuliaConロゴは [JuliaCon公式サイトの素材](https://github.com/JuliaCon/www.juliacon.org/blob/d820d5de3e2dc4214ebc7388a07d8a242702c7c9/_assets/shared/img/logo_20.svg) を使用しています。
- フォントはBricolage GrotesqueとDM Sansを同梱しています。いずれもSIL Open Font Licenseです。
