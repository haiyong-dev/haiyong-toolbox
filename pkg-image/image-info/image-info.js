const imgTool=require('../../utils/image-tool')
const toolShare=require('../../utils/tool-share')
Page(Object.assign({data:{imagePath:'',result:'请选择图片'},choose(){imgTool.chooseImage(file=>{const info=file.info,ratio=(info.width/info.height).toFixed(3),text=`宽度：${info.width}px\n高度：${info.height}px\n比例：${ratio}\n文件大小：${imgTool.formatSize(file.size)}\n格式：${info.type||'未知'}\n路径：${file.path}`;this.setData({imagePath:file.path,result:text})})},copy(){wx.setClipboardData({data:this.data.result})}},toolShare('图片尺寸信息','/pkg-image/image-info/image-info')))
