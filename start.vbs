Set sh = CreateObject("WScript.Shell")
sh.CurrentDirectory = "C:\Users\fabio.romero\bichos"
sh.Run """C:\Users\fabio.romero\bichos\node_modules\electron\dist\electron.exe"" ""C:\Users\fabio.romero\bichos""", 0, False
