# 還沒生成的 9 張圖（Flow 擋下自動操作，請手動貼上）

設定：Nano Banana、16:9、2K。前面都接這段共同開頭（場景圖除外）：

> Epic hand-painted storybook illustration for a mobile game slideshow, cinematic wide composition, rich painterly brushwork, atmospheric depth. Keep the bottom fifth of the image dark and calm for subtitles. No text, no letters, no UI. Scene:

放法：開場與結局圖存成 `art/intro0.webp`～`intro4.webp`、`art/ending0.webp`～`ending2.webp`，再到 `js/art.js` 的 `STORY_ART` 填上，例如 `intro0: 'art/intro0.webp'`，並加進 `sw.js` 的 `FILES`。

1. **bg-abyss（地底戰場，放 tools/flow原圖/bg-abyss.jpg 後執行 process.py）**
Hand-painted 2D mobile game battle background, polished storybook fantasy environment art, rich painterly brushwork, dark underground with glowing orange light and deep blue shadows. High three-quarter camera looking down at an open arena. The scenery occupies only the top quarter and the side edges; the lower three quarters is wide empty flat walkable ground with no objects on it. Place: a vast cavern deep under the island, giant stalactites, broken ancient stone pillars wrapped with torn yellow paper talismans without readable text and thick sacred rope, glowing lava rivers far in the back, cracked dark basalt floor with faint thin ember cracks. No characters, no text, no UI.
2. **intro0** seventh lunar month night, high aerial view of a misty Taiwanese mountain village and an old swallowtail-roof temple glowing with red lanterns, full moon, faint blue ghost lights drifting out of the forest.
3. **intro1** cutaway view under a Taiwanese temple: above, a huge sacred guardian stone cracks in half with orange light bursting out; far below, a gigantic sleeping water buffalo made of rock with glowing lava cracks opens one burning eye.
4. **intro2** Taiwanese folklore monsters waking up in fog: a tiger granny in a flowered shawl peeking from behind a door, a long-haired ghost lady in white under pandanus trees, a snake lord coiled on a red brick swallowtail roof, small red-hooded forest imps with yellow eyes in the bushes. Spooky but family friendly, no blood.
5. **intro3** four chibi heroes with large heads gather in front of a glowing Taiwanese temple: a sturdy temple guardian with teal green painted opera face, golden crown with pompoms and a big flat wooden paddle; a Taoist priest in yellow robe and black hat with a peach wood sword; a smiling herbal grandmother in blue blouse with a basket of herbs; a young mountain hunter with red woven headband and a bow. Incense smoke, heroic pose.
6. **intro4** seen from behind, the same four small chibi heroes walk up mossy stone steps into a giant foggy cypress forest, the front one holds a glowing red paper lantern; many pairs of glowing yellow eyes watch from the dark trees.
7. **ending0** a gigantic rock water buffalo falls asleep in a cavern, lava cracks dimming to a soft glow, a Taoist priest in yellow robe places the last yellow talisman on a mended guardian stone.
8. **ending1** quiet seashore at first light, a gentle ghost lady in white receives a warm rice dumpling from a smiling herbal grandmother beside a small lantern-lit food cart, little red-hooded imps waving from the bushes.
9. **ending2** sunrise over a Taiwanese temple plaza, seven chibi heroes drink herbal tea and laugh together at a street stall, lanterns still glowing, warm golden light.

---
# 想把改色版換成全新原畫時再用（可選）

角色圖共同開頭：Hand-painted 2D mobile game character sprite sheet, polished storybook fantasy art, cute but eerie chibi proportions exactly 2 heads tall, very large head, chunky simple shapes, readable at small size. Four full-body poses of the exact same character in one single row, evenly spaced with wide empty gaps, same scale, feet on the same baseline, all facing right: 1 idle, 2 walking, 3 attacking, 4 casting with arms raised. Solid flat pure magenta #FF00FF background, no ground, no shadow, no text. No pink or purple on the character. Character:

- **hongyi 紅衣囡仔**：an original little ghost girl in an old-fashioned bright red dress and red shoes, black bob hair, pale face, holding a small faded family photo, lonely more than scary, no blood.
- **hushi 夜班護士**：a ghostly night-shift nurse in a vintage white uniform and cap, dark circles under glowing eyes, holding a glowing green syringe and a clipboard.
- **bingren 候診病患**：a pale tired ghost patient in striped hospital pajamas, bare feet, clutching a paper queue number without readable text.
- **yuanzhang 院長**：an old hospital director ghost in a long white coat and teal surgical cap, stern moustache, holding an oversized scalpel.
- **bg-hospital**：Hand-painted 2D mobile game battle background, abandoned Taiwanese hospital lobby at night, broken windows with moonlight, flickering green fluorescent lights, a red glowing sign without text above double doors, rusty beds at the side edges; the lower three quarters is empty flat tiled floor. No characters, no text.
