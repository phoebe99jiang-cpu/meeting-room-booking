# Roomly 迁移导读

Roomly 已从 Vue 3 和 JavaScript 迁移到 React 19 和 TypeScript，保留了原先的预约规则、页面布局和浏览器存储结构。可以先在[在线演示](https://phoebe99jiang-cpu.github.io/meeting-room-booking/)中完成一次预约，再顺着下面的路径读代码。

## 从一次预约开始

1. 在任意空闲时间格点一下。Timeline.tsx 只把日期、会议室编号和格子索引传给 App.tsx 的 selectCell。
2. 再点结束格。schedule.ts 的 pickSlot 负责决定延长还是重新起选。比如点 10:00 和 10:30 两格，预约区间是 [10:00, 11:00)，下一场可以从 11:00 开始。
3. 如果第二次点到第五格，slotError 返回 duration。页面保留起点，用户能重新选结束格。这里沿用 Roomly 的演示规则。
4. 点击预订，BookingForm.tsx 在本地维护草稿。人数上限、可选的结束时间和错误提示都从草稿与当前日程计算。
5. 确认时，useBookings.ts 调用 storage.ts。读取已有预约、检查权限及版本、检测冲突和写入操作都在同一个 IndexedDB 读写事务中完成。
6. 写入成功后通过 BroadcastChannel 通知同源的其他标签页重读数据。消息用于刷新界面，事务负责阻止冲突。

## 对照 Vue 与 React

| 旧版写法 | React 版位置 | 这里为什么这样处理 |
| --- | --- | --- |
| ref 与 reactive | App.tsx、BookingForm.tsx 的 useState | 日期、筛选条件、输入内容需要跨渲染保留，更新对象时创建新对象 |
| computed | 直接计算或用 useMemo | 列表只依赖日期和预约，时钟每秒变化时可以复用结果 |
| watch 与生命周期 | useBookings.ts 的 useEffect | 挂载时订阅广播、焦点和定时器，卸载时关闭，避免重复订阅 |
| 模板 ref 与 nextTick | Timeline.tsx 的 useRef、useLayoutEffect | 在浏览器绘制前测量可视宽度，按整格布局。切换日期用 key 重建时间表 |
| props 和 emit | Toolbar.tsx、BookingForm.tsx 中的 Props 与回调 | 父组件决定状态变化，子组件传回经过类型检查的值 |
| 响应式语言变量 | i18n.tsx 的 Context | 统一语言设置和时间、楼层、错误提示的格式化 |

## TypeScript 类型设计

- types.ts 里 Cell 表示用户点击，SlotRange 表示完整区间，BookingDraft 多了标题和人数，SavedBooking 必须有 id 和 revision。临时选择和已保存的记录有不同的约束。
- DialogState 用 kind 区分房间、表单、预约详情和取消确认。访问 room 之前，先判断当前是否为房间弹窗。
- Toolbar.tsx 的 `Filter<T>` 让下拉选项与回调使用同一种值类型，数字楼层和设备名称各自有约束。
- 类型检查无法判断一个时段是否刚刚被别人订走。存储层仍须用最新数据重新校验。

## 验收时可以试什么

先选明天，找到连续空闲的两格并创建预约。刷新页面，再从“我的预约”修改或取消。另开一个同一网址的标签页，切换演示用户，两边先打开相同时段的表单，再提交其中一份。另一边应提示冲突。独立的本地 HTML 与 GitHub Pages 不共享存储。

本地项目用 npm ci 安装依赖。npm test 跑规则及存储测试，npm run build 执行严格类型检查并打包，npm run test:browser 在安装了 Chrome 的电脑上检查打包后的交互。
